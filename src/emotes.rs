use serde_json::{json, Value};
use std::{
    collections::HashMap,
    sync::{Arc, Mutex, RwLock},
};

type Entries = HashMap<String, String>;
#[derive(Default)]
pub struct Index(HashMap<char, Vec<(String, String)>>);
#[derive(Default)]
pub struct Catalog {
    entries: Mutex<HashMap<u8, Entries>>,
    index: RwLock<Arc<Index>>,
}
impl Catalog {
    pub fn count(&self) -> usize {
        self.index.read().unwrap().0.values().map(Vec::len).sum()
    }
    pub fn replace(&self, source: u8, batch: Entries) {
        let mut sources = self.entries.lock().unwrap();
        sources.insert(source, batch);
        let mut order: Vec<_> = sources.keys().copied().collect();
        order.sort();
        let mut entries = Entries::new();
        for source in order {
            entries.extend(sources[&source].clone());
        }
        let mut index = Index::default();
        for (code, url) in entries.iter().filter(|(code, _)| !code.is_empty()) {
            index
                .0
                .entry(code.chars().next().unwrap())
                .or_default()
                .push((code.clone(), url.clone()));
        }
        for candidates in index.0.values_mut() {
            candidates.sort_by(|a, b| b.0.len().cmp(&a.0.len()).then_with(|| a.0.cmp(&b.0)));
        }
        *self.index.write().unwrap() = Arc::new(index);
    }
    pub fn snapshot(&self) -> Arc<Index> {
        self.index.read().unwrap().clone()
    }
}
impl Index {
    pub fn text(&self, text: &str) -> Vec<Value> {
        let mut out = Vec::new();
        let mut at = 0;
        let mut start = 0;
        let mut previous = None::<char>;
        while at < text.len() {
            let ch = text[at..].chars().next().unwrap();
            let hit = if previous.is_none_or(|ch| !ch.is_alphanumeric()) {
                self.0.get(&ch).and_then(|candidates| {
                    candidates.iter().find(|(code, _)| {
                        text[at..].starts_with(code)
                            && text[at + code.len()..]
                                .chars()
                                .next()
                                .is_none_or(|next| !next.is_alphanumeric())
                    })
                })
            } else {
                None
            };
            if let Some((code, url)) = hit {
                if start < at {
                    out.push(json!({"type":"text","value":&text[start..at]}));
                }
                out.push(json!({"type":"emote","code":code,"url":url}));
                at += code.len();
                start = at;
                previous = code.chars().last();
            } else {
                at += ch.len_utf8();
                previous = Some(ch);
            }
        }
        if start < text.len() {
            out.push(json!({"type":"text","value":&text[start..]}));
        }
        out
    }
}

async fn get(client: &reqwest::Client, url: &str) -> Option<Value> {
    let response = client.get(url).send().await.ok()?;
    if response.status() == reqwest::StatusCode::NOT_FOUND {
        return Some(Value::Null);
    }
    response.error_for_status().ok()?.json().await.ok()
}
fn bttv(value: &Value, channel: bool) -> Entries {
    let emotes: Vec<&Value> = if channel {
        ["channelEmotes", "sharedEmotes"]
            .iter()
            .flat_map(|key| value[*key].as_array().into_iter().flatten())
            .collect()
    } else {
        value.as_array().into_iter().flatten().collect()
    };
    emotes
        .into_iter()
        .filter_map(|emote| {
            Some((
                emote["code"].as_str()?.into(),
                format!(
                    "https://cdn.betterttv.net/emote/{}/2x",
                    emote["id"].as_str()?
                ),
            ))
        })
        .collect()
}
fn seven(value: &Value, channel: bool) -> Entries {
    let set = if channel { &value["emote_set"] } else { value };
    set["emotes"]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(|emote| {
            let code = emote["name"].as_str()?;
            let host = &emote["data"]["host"];
            let url = host["url"].as_str();
            let file = host["files"].as_array().and_then(|files| {
                files
                    .iter()
                    .find_map(|file| file["name"].as_str().filter(|name| *name == "2x.webp"))
            });
            let url = match (url, file) {
                (Some(base), Some(file)) => format!(
                    "{}{base}/{file}",
                    if base.starts_with("//") { "https:" } else { "" }
                ),
                _ => format!(
                    "https://cdn.7tv.app/emote/{}/2x.webp",
                    emote["id"].as_str()?
                ),
            };
            Some((code.into(), url))
        })
        .collect()
}
fn ffz(value: &Value) -> Entries {
    value["sets"]
        .as_object()
        .into_iter()
        .flat_map(|sets| sets.values())
        .flat_map(|set| set["emoticons"].as_array().into_iter().flatten())
        .filter_map(|emote| {
            let code = emote["name"].as_str()?;
            let source = emote["animated"]["2"]
                .as_str()
                .or_else(|| emote["urls"]["2"].as_str());
            let url = source
                .map(|url| format!("{}{url}", if url.starts_with("//") { "https:" } else { "" }))
                .unwrap_or_else(|| {
                    format!("https://cdn.frankerfacez.com/emoticon/{}/2", emote["id"])
                });
            Some((code.into(), url))
        })
        .collect()
}
pub async fn load(catalog: &Catalog, channel: Option<&str>) {
    let Ok(client) = reqwest::Client::builder()
        .timeout(std::time::Duration::from_secs(6))
        .build()
    else {
        return;
    };
    let urls = match channel {
        Some(id) => [
            format!("https://api.betterttv.net/3/cached/users/twitch/{id}"),
            format!("https://7tv.io/v3/users/twitch/{id}"),
            format!("https://api.frankerfacez.com/v1/room/id/{id}"),
        ],
        None => [
            "https://api.betterttv.net/3/cached/emotes/global".into(),
            "https://7tv.io/v3/emote-sets/global".into(),
            "https://api.frankerfacez.com/v1/set/global".into(),
        ],
    };
    let (a, b, c) = tokio::join!(
        get(&client, &urls[0]),
        get(&client, &urls[1]),
        get(&client, &urls[2])
    );
    let priority = if channel.is_some() { 10 } else { 0 };
    if let Some(value) = a {
        catalog.replace(priority, bttv(&value, channel.is_some()));
    }
    if let Some(value) = b {
        catalog.replace(priority + 1, seven(&value, channel.is_some()));
    }
    if let Some(value) = c {
        catalog.replace(priority + 2, ffz(&value));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn indexed_matching_preserves_unicode_boundaries_and_longest_codes() {
        let catalog = Catalog::default();
        catalog.replace(
            0,
            [
                ("Pog".into(), "short".into()),
                ("Pog!".into(), "long".into()),
            ]
            .into(),
        );
        let parts = catalog.snapshot().text("🌵 Pog! notPog Pog, café");
        assert_eq!(parts[0]["value"], "🌵 ");
        assert_eq!(parts[1]["url"], "long");
        assert_eq!(parts[2]["value"], " notPog ");
        assert_eq!(parts[3]["url"], "short");
        assert_eq!(parts[4]["value"], ", café");
    }
    #[test]
    fn snapshots_are_stable_and_channel_codes_override_globals() {
        let catalog = Catalog::default();
        catalog.replace(0, [("Hi".into(), "global".into())].into());
        let old = catalog.snapshot();
        catalog.replace(1, [("Hi".into(), "channel".into())].into());
        catalog.replace(0, [("Hi".into(), "late-global".into())].into());
        assert_eq!(old.text("Hi")[0]["url"], "global");
        assert_eq!(catalog.snapshot().text("Hi")[0]["url"], "channel");
        catalog.replace(1, Entries::new());
        assert_eq!(catalog.snapshot().text("Hi")[0]["url"], "late-global");
    }
    #[test]
    fn provider_channel_and_shared_sets_keep_their_names_and_asset_urls() {
        assert_eq!(bttv(&json!({"channelEmotes":[{"code":"Local","id":"1"}],"sharedEmotes":[{"code":"Shared","id":"2"}]}),true).len(),2);
        let set = json!({"emote_set":{"emotes":[{"id":"e","name":"Wave","data":{"host":{"url":"//cdn.7tv.app/emote/e","files":[{"name":"2x.webp"}]}}}]}});
        assert_eq!(
            seven(&set, true)["Wave"],
            "https://cdn.7tv.app/emote/e/2x.webp"
        );
        let set = json!({"sets":{"1":{"emoticons":[{"id":5,"name":"Dance","animated":{"2":"//cdn.example/animated"}}]}}});
        assert_eq!(ffz(&set)["Dance"], "https://cdn.example/animated");
    }
}
