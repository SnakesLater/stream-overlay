use serde_json::{json, Value};
use std::collections::HashMap;

fn valid_color(value: &str) -> bool {
    value.len() == 7 && value.starts_with('#') && value[1..].bytes().all(|b| b.is_ascii_hexdigit())
}
fn mix(a: &str, b: &str, amount: f64) -> String {
    let mut result = String::from("#");
    for i in [1, 3, 5] {
        let a = u8::from_str_radix(&a[i..i + 2], 16).unwrap() as f64;
        let b = u8::from_str_radix(&b[i..i + 2], 16).unwrap() as f64;
        result.push_str(&format!("{:02x}", (a + (b - a) * amount).round() as u8));
    }
    result
}

pub fn parse(raw: &str) -> Option<Value> {
    let colors: HashMap<String, String> = toml::from_str(raw).ok()?;
    let get = |name: &str| colors.get(name).filter(|c| valid_color(c)).cloned();
    let bg = get("background")?;
    let fg = get("foreground")?;
    let accent = get("accent")
        .or_else(|| get("color4"))
        .unwrap_or_else(|| fg.clone());
    let pick = |old: &str, modern: &str, fallback: String| {
        get(old).or_else(|| get(modern)).unwrap_or(fallback)
    };
    let mut vars = json!({
        "--bg": bg,
        "--bg-dark": get("dark_background").unwrap_or_else(|| mix(&bg, "#000000", 0.15)),
        "--bg-darker": get("darker_background").unwrap_or_else(|| mix(&bg, "#000000", 0.3)),
        "--bg-lighter": get("lighter_background").unwrap_or_else(|| mix(&bg, &fg, 0.08)),
        "--fg": fg,
        "--fg-dark": get("dark_foreground").unwrap_or_else(|| mix(&bg, &fg, 0.75)),
        "--fg-light": get("light_foreground").unwrap_or_else(|| mix(&fg, "#ffffff", 0.2)),
        "--accent": accent,
        "--selection": pick("selection", "selection_background", mix(&bg, &accent, 0.3)),
        "--muted": get("muted").unwrap_or_else(|| mix(&bg, &fg, 0.7)),
        "--border": mix(&bg, &accent, 0.58),
        "--red": pick("red", "color1", accent.clone()),
        "--green": pick("green", "color2", fg.clone()),
        "--yellow": pick("yellow", "color3", accent.clone()),
        "--blue": pick("blue", "color4", accent.clone()),
        "--magenta": pick("magenta", "color5", accent.clone()),
        "--cyan": pick("cyan", "color6", fg.clone()),
        "--orange": pick("orange", "color3", accent.clone()),
        "--brown": get("brown").unwrap_or_else(|| mix(&bg, &accent, 0.5)),
    });
    for i in 0..16 {
        let fallback = match i % 8 {
            0 => bg.clone(),
            1 => vars["--red"].as_str()?.to_string(),
            2 => vars["--green"].as_str()?.to_string(),
            3 => vars["--yellow"].as_str()?.to_string(),
            4 => vars["--blue"].as_str()?.to_string(),
            5 => vars["--magenta"].as_str()?.to_string(),
            6 => vars["--cyan"].as_str()?.to_string(),
            _ => fg.clone(),
        };
        vars[format!("--ansi-{i}")] = json!(get(&format!("color{i}")).unwrap_or(fallback));
    }
    Some(vars)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn modern_palette_has_derived_surfaces_and_ansi_colors() {
        let vars = parse("background = '#0e091d'\nforeground = '#14B9B5'\naccent = '#BE3F50'\ncolor6 = '#FF7F41'").unwrap();
        assert_eq!(vars["--bg"], "#0e091d");
        assert_eq!(vars["--ansi-6"], "#FF7F41");
        assert!(valid_color(vars["--bg-lighter"].as_str().unwrap()));
    }
    #[test]
    fn legacy_values_are_preserved_and_invalid_input_is_rejected() {
        let vars = parse("background = '#001122'\nforeground = '#ffffff'\ndark_background = '#000011'\nmuted = '#334455'").unwrap();
        assert_eq!(vars["--bg-dark"], "#000011");
        assert_eq!(vars["--muted"], "#334455");
        assert!(parse("background = 'invalid'\nforeground = '#ffffff'").is_none());
    }
}
