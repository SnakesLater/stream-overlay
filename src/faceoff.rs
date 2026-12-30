// Adjudicate chat once, before fan-out. Renderers never write match results.
use rand::seq::SliceRandom;
use serde_json::{json, Value};
use std::{
    collections::{HashMap, VecDeque},
    io::{self, Write},
    path::Path,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};

const FILE: &str = ".faceoff-records.local.json";
const READY: u64 = 2700;
const ARENAS: &str = include_str!("../web/artwork/faceoff-arenas.json");

// Draw once per accepted challenge, before broadcasting to the overlays.
#[derive(Default)]
struct ArenaRotation {
    remaining: Vec<&'static str>,
    last: Option<&'static str>,
}
impl ArenaRotation {
    fn next(&mut self) -> &'static str {
        if self.remaining.is_empty() {
            self.remaining = serde_json::from_str(ARENAS).expect("invalid bundled arena list");
            self.remaining.shuffle(&mut rand::thread_rng());
            if self.remaining.last().copied() == self.last {
                self.remaining.rotate_left(1);
            }
        }
        let arena = self.remaining.pop().expect("empty bundled arena list");
        self.last = Some(arena);
        arena
    }
}

type Record = [u64; 3]; // W, L, D from the lower Twitch ID's perspective
#[derive(Default, serde::Serialize, serde::Deserialize)]
struct Book {
    pairs: HashMap<String, Record>,
    #[serde(skip)]
    lifetime: HashMap<String, Record>,
}
fn reverse([w, l, d]: Record) -> Record {
    [l, w, d]
}
fn add(dst: &mut Record, src: Record) {
    for i in 0..3 {
        dst[i] += src[i]
    }
}
impl Book {
    fn load(path: &Path) -> io::Result<Self> {
        let file = match std::fs::File::open(path) {
            Ok(file) => file,
            Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(Self::default()),
            Err(e) => return Err(e),
        };
        let mut book: Self = serde_json::from_reader(file)?;
        for (key, &record) in &book.pairs {
            let (a, b) = key.split_once(':').ok_or(io::ErrorKind::InvalidData)?;
            add(book.lifetime.entry(a.into()).or_default(), record);
            add(book.lifetime.entry(b.into()).or_default(), reverse(record));
        }
        Ok(book)
    }
    fn save(&self, path: &Path) -> io::Result<()> {
        let dir = path
            .parent()
            .filter(|d| !d.as_os_str().is_empty())
            .unwrap_or(Path::new("."));
        let mut tmp = tempfile::NamedTempFile::new_in(dir)?;
        serde_json::to_writer(&mut tmp, self)?;
        tmp.flush()?;
        tmp.as_file().sync_all()?;
        tmp.persist(path)?;
        Ok(())
    }
    fn matchup(&self, [a, b]: &[String; 2]) -> Value {
        let pair = self
            .pairs
            .get(&format!("{}:{}", a.min(b), a.max(b)))
            .copied()
            .unwrap_or_default();
        let lifetime = [a, b].map(|id| self.lifetime.get(id).copied().unwrap_or_default());
        let pair = if a < b { pair } else { reverse(pair) };
        json!({"lifetime":lifetime, "pair":pair})
    }
    fn record(&mut self, [a, b]: &[String; 2], score: [u64; 2]) {
        if score == [0, 0] {
            return;
        }
        let result = match score[0].cmp(&score[1]) {
            std::cmp::Ordering::Greater => [1, 0, 0],
            std::cmp::Ordering::Less => [0, 1, 0],
            _ => [0, 0, 1],
        };
        add(self.lifetime.entry(a.clone()).or_default(), result);
        add(self.lifetime.entry(b.clone()).or_default(), reverse(result));
        add(
            self.pairs
                .entry(format!("{}:{}", a.min(b), a.max(b)))
                .or_default(),
            if a < b { result } else { reverse(result) },
        );
    }
}

struct Round {
    start: Instant,
    end: u64,
    ids: [String; 2],
    codes: [String; 2],
    score: [u64; 2],
}
#[derive(Default)]
struct State {
    viewers: VecDeque<(u64, u64)>,
    next: u64,
    recent: HashMap<String, Value>,
    order: VecDeque<String>,
    round: Option<Round>,
    cooldown: Option<Instant>,
    book: Option<Book>,
    arenas: ArenaRotation,
}
#[derive(Clone, Default)]
pub struct League(Arc<Mutex<State>>);
pub struct Viewer {
    league: League,
    id: u64,
}
impl Drop for Viewer {
    fn drop(&mut self) {
        let mut s = self.league.0.lock().unwrap();
        s.viewers.retain(|v| v.0 != self.id);
        if s.viewers.is_empty() {
            s.recent.clear();
            s.order.clear()
        }
    }
}
impl League {
    pub fn watch(&self, seconds: f64) -> Viewer {
        let mut s = self.0.lock().unwrap();
        s.next += 1;
        let id = s.next;
        s.viewers
            .push_back((id, (seconds.clamp(3., 30.) * 1000.).round() as u64));
        Viewer {
            league: self.clone(),
            id,
        }
    }
    pub fn observe(&self, msg: &mut Value) {
        let mut s = self.0.lock().unwrap();
        let now = Instant::now();
        s.settle(now);
        if let Some(end) = s.observe(msg, now) {
            let league = self.clone();
            std::thread::spawn(move || {
                std::thread::sleep(Duration::from_millis(end));
                league.0.lock().unwrap().settle(Instant::now());
            });
        }
    }
}
impl State {
    fn settle(&mut self, now: Instant) {
        if !self
            .round
            .as_ref()
            .is_some_and(|r| now.duration_since(r.start).as_millis() >= r.end as u128)
        {
            return;
        }
        let r = self.round.take().unwrap();
        if r.score == [0, 0] {
            return;
        }
        if let Some(book) = self.book.as_mut() {
            book.record(&r.ids, r.score);
            if book.save(Path::new(FILE)).is_err() {
                eprintln!("Cannot save faceoff records");
            }
        }
    }
    fn observe(&mut self, msg: &mut Value, now: Instant) -> Option<u64> {
        if self.viewers.is_empty() && self.round.is_none() {
            return None;
        }
        let parts = msg["segments"].as_array()?;
        let faces: Vec<_> = parts
            .iter()
            .filter(|v| v["type"] == "emote" && v["code"].is_string())
            .collect();
        let face = faces.last()?;
        let name = msg["user"].as_str()?;
        let login = msg["login"].as_str().unwrap_or(name).to_ascii_lowercase();
        let line = parts
            .iter()
            .filter_map(|v| v["code"].as_str().or_else(|| v["value"].as_str()))
            .collect::<String>();
        let words: Vec<_> = line.split_whitespace().collect();
        let cmd = words.first()?.to_ascii_uppercase();
        let challenge = matches!(cmd.as_str(), "!3VE" | "!EV3" | "!3V3")
            && words.len() == 3
            && words[2].starts_with('@');
        let mut started = None;
        let mut event = None;
        let fighter = json!({"name":name,"id":msg["user_id"],"code":face["code"],"url":face["url"],"color":msg["color"]});
        if challenge {
            let &(_, ms) = self.viewers.front()?;
            let rival = self.recent.get(&words[2][1..].to_ascii_lowercase())?;
            if self.cooldown.is_some_and(|until| now < until)
                || faces.len() != 1
                || fighter["code"] != words[1]
                || rival["code"] == fighter["code"]
                || fighter["id"] == rival["id"]
            {
                return None;
            }
            let attacker = usize::from(cmd == "!EV3");
            let mut players = [fighter.clone(), rival.clone()];
            players.swap(0, attacker);
            let ids = players
                .each_ref()
                .map(|v| v["id"].as_str().unwrap_or("").to_string());
            if ids
                .iter()
                .any(|id| id.is_empty() || !id.bytes().all(|b| b.is_ascii_digit()))
            {
                return None;
            }
            let codes = players
                .each_ref()
                .map(|v| v["code"].as_str().unwrap().to_string());
            if self.book.is_none() {
                self.book = Book::load(Path::new(FILE))
                    .map_err(|_| {
                        eprintln!("Cannot load faceoff records; existing file left intact")
                    })
                    .ok();
            }
            // Mirror timing() in web/emote-faceoff.js. Replay lasts as long as
            // charging, plus 320 ms for the final vote to land.
            let close = 4100 + ms;
            let end = close + 1100 + (close - READY) + 320;
            event = Some(json!({
                "fighters":players, "attacker":attacker, "seconds":ms as f64/1000.0,
                "arenaName":self.arenas.next(),
                "records":self.book.as_ref().map(|b|b.matchup(&ids)),
            }));
            self.round = Some(Round {
                start: now,
                end,
                ids,
                codes,
                score: [0, 0],
            });
            self.cooldown = Some(now + Duration::from_millis(end + 2300));
            started = Some(end);
        } else if let Some(r) = &mut self.round {
            let elapsed = now.duration_since(r.start).as_millis() as u64;
            let matches = r
                .codes
                .each_ref()
                .map(|code| faces.iter().any(|v| v["code"] == *code));
            if (READY..r.end).contains(&elapsed) && matches[0] != matches[1] {
                let side = usize::from(matches[1]);
                r.score[side] += 1;
                event = Some(json!({"side":side,"elapsed":elapsed}));
            }
        }
        if !self.viewers.is_empty() {
            self.order.retain(|key| *key != login);
            self.order.push_back(login.clone());
            self.recent.insert(login, fighter);
            if self.order.len() > 4096 {
                self.recent.remove(&self.order.pop_front().unwrap());
            }
        }
        if let Some(data) = event {
            msg["duel"] = data
        }
        started
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::os::unix::fs::PermissionsExt;

    #[test]
    fn reversed_pair_and_lifetime_survive_restart() {
        let temp = tempfile::tempdir().unwrap();
        let file = temp.path().join("test.json");
        let mut book = Book::load(&file).unwrap();
        let ab = ["20".into(), "11".into()];
        let ba = ["11".into(), "20".into()];
        book.record(&ab, [2, 1]);
        book.record(&ba, [2, 3]);
        book.record(&ba, [1, 1]);
        book.record(&ab, [0, 0]);
        book.record(&["20".into(), "42".into()], [1, 2]);
        book.save(&file).unwrap();
        assert_eq!(file.metadata().unwrap().permissions().mode() & 0o077, 0);
        let book = Book::load(&file).unwrap();
        assert_eq!(
            book.matchup(&ab),
            json!({"pair":[2,0,1],"lifetime":[[2,1,1],[0,2,1]]})
        );
        assert_eq!(book.matchup(&ba)["pair"], json!([0, 2, 1]));
        assert_eq!(
            book.matchup(&["42".into(), "11".into()])["pair"],
            json!([0, 0, 0])
        );
    }

    #[test]
    fn each_arena_once_per_cycle_with_no_boundary_repeat() {
        let mut rotation = ArenaRotation::default();
        let expected: std::collections::HashSet<&str> = serde_json::from_str(ARENAS).unwrap();
        assert_eq!(expected.len(), 5);
        let mut previous = None;
        for _ in 0..20 {
            let mut seen = std::collections::HashSet::new();
            for _ in 0..expected.len() {
                let arena = rotation.next();
                assert_ne!(Some(arena), previous);
                seen.insert(arena);
                previous = Some(arena);
            }
            assert_eq!(seen, expected);
        }
    }

    #[test]
    fn one_contest_for_two_views_and_no_preview_contests() {
        let league = League::default();
        let now = Instant::now();
        let mut rival = json!({"user":"One","login":"one","user_id":"1","segments":[{"type":"emote","code":"Sun"}]});
        let mut cmd = json!({"user":"Two","user_id":"2","segments":[{"value":"!EV3 "},{"type":"emote","code":"Moon"},{"value":" @ONE"}]});
        league.observe(&mut rival);
        assert!(league.0.lock().unwrap().recent.is_empty());
        let _a = league.watch(9.);
        let _b = league.watch(3.);
        let mut s = league.0.lock().unwrap();
        s.book = Some(Book::default());
        s.observe(&mut rival, now);
        assert_eq!(s.observe(&mut cmd, now), Some(24920));
        assert_eq!(cmd["duel"]["fighters"][0]["id"], "1");
        assert_eq!(cmd["duel"]["arenaName"].as_str(), s.arenas.last);
        assert_eq!(s.observe(&mut cmd, now), None);
        assert_eq!(s.arenas.remaining.len(), 4);
        let mut mixed = json!({"user":"fan","segments":[{"type":"emote","code":"Sun"},{"type":"emote","code":"Moon"}]});
        s.observe(&mut mixed, now + Duration::from_millis(3000));
        let mut vote = json!({"user":"fan","segments":[{"type":"emote","code":"Moon"},{"type":"emote","code":"Moon"}]});
        for ms in [2699, 2700, 13100, 24919, 24920] {
            s.observe(&mut vote, now + Duration::from_millis(ms));
        }
        assert_eq!(s.round.as_ref().unwrap().score, [0, 3]);
    }
}
