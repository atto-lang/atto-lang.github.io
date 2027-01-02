use serde_json::Value;
use std::{collections::HashSet, env, fs, path::Path, process::Command};
mod matrix;
fn main() {
    let r = Command::new("node")
        .arg(".github/scripts/quiz-proof/src/load.mjs")
        .output()
        .unwrap();
    assert!(r.status.success(), "{}", String::from_utf8_lossy(&r.stderr));
    let data: Value = serde_json::from_slice(&r.stdout).unwrap();
    let bank = data["bank"].as_array().unwrap();
    let mut prompts = HashSet::new();
    let mut ids = HashSet::new();
    let mut cases = HashSet::new();
    let mut issues = 0;
    let mut labs = vec![];
    for (i, q) in bank.iter().enumerate() {
        let mut flag = |reason: &str| {
            eprintln!("Q{} {reason}", i + 1);
            issues += 1;
        };
        let prompt = q["prompt"].as_str().unwrap();
        if !prompts.insert(prompt) || prompt.trim().is_empty() {
            flag("empty or repeated prompt")
        }
        if !ids.insert(q["id"].as_str().unwrap_or(""))
            || !cases.insert(q["tryIt"].as_str().unwrap_or(""))
        {
            flag("duplicate ID or practice case")
        }
        let paths = q["diagram"].as_str().unwrap().lines().count();
        for field in ["scenarios", "outcomes"] {
            if let Some(labels) = q[field].as_array() {
                if labels.len() != paths {
                    flag("diagram labels must match its paths")
                }
            }
        }
        let probes = match &q["predict"] {
            Value::Array(rows) if rows.len() == paths => rows.as_slice(),
            Value::String(_) => std::slice::from_ref(&q["predict"]),
            _ => &[],
        };
        if probes.is_empty()
            || probes
                .iter()
                .any(|probe| !probe.as_str().unwrap_or("").ends_with('?'))
        {
            flag("missing prediction prompt")
        }
        let unique_probes: HashSet<_> = probes.iter().filter_map(Value::as_str).collect();
        if unique_probes.len() != probes.len() {
            flag("duplicate prediction prompts across diagram paths")
        }
        if q["diagram"].as_str().unwrap().contains("thread thread") {
            flag("repeated thread in a diagram")
        }
        if prompt.to_lowercase().contains("in the hint") {
            flag("required context hidden in hint")
        }
        for field in [
            "id",
            "legacy",
            "tryIt",
            "hint",
            "explanation",
            "reference",
            "level",
            "topic",
        ] {
            if q[field].as_str().unwrap_or("").trim().is_empty() {
                flag(field)
            }
        }
        let path = q["reference"].as_str().unwrap_or("");
        if let Ok(spec) = env::var("ATTO_SPEC") {
            if path != "cli" && !Path::new(&spec).join(format!("{path}.md")).is_file() {
                flag("missing spec page")
            }
        }
        let glossary = data["glossary"].as_object().unwrap();
        for text in [
            prompt,
            q["hint"].as_str().unwrap(),
            q["tryIt"].as_str().unwrap(),
            q["explanation"].as_str().unwrap(),
        ]
        .into_iter()
        .chain(
            q["correct"]
                .as_array()
                .unwrap()
                .iter()
                .map(|a| a.as_str().unwrap()),
        ) {
            for word in text.split(|c: char| !c.is_ascii_alphanumeric() && c != '_') {
                if word.len() > 1
                    && word.bytes().all(|c| c.is_ascii_uppercase())
                    && !glossary
                        .get(word)
                        .and_then(Value::as_str)
                        .is_some_and(|v| !v.trim().is_empty())
                {
                    flag(&format!("undefined abbreviation {word}"));
                }
            }
        }
        let mut seen = HashSet::new();
        let correct = q["correct"].as_array().unwrap();
        let alternatives = q["alternatives"].as_array().unwrap();
        if correct.is_empty() || alternatives.is_empty() || correct.len() + alternatives.len() < 3 {
            flag("answer count")
        }
        for clue in probes.iter().chain([&q["hint"], &q["tryIt"]]) {
            let text = clue.as_str().unwrap().to_lowercase();
            if correct.iter().filter_map(Value::as_str).any(|answer| {
                let key = answer.to_lowercase();
                text == key || (key.len() > 30 && text.contains(&key))
            }) {
                flag("clue repeats a correct answer")
            }
        }
        for a in alternatives {
            if a[1].as_str().unwrap_or("").trim().is_empty() {
                flag("alternative lacks feedback")
            }
        }
        for a in correct.iter().chain(alternatives.iter().map(|a| &a[0])) {
            let s = a.as_str().unwrap().trim().to_lowercase();
            if s.is_empty() || !seen.insert(s) {
                flag("empty or repeated answer")
            }
        }
        for unclear in [
            "a private edit",
            "in one pool",
            "its worker.",
            "the next data receive must wait",
            "save the handler’s continuation",
            "approved build",
        ] {
            if prompt.to_lowercase().contains(unclear) {
                flag(unclear)
            }
        }
        if let Some(lab) = q["lab"].as_array() {
            labs.push(lab[1].as_str().unwrap());
        }
    }
    assert_eq!(bank.len(), 237);
    assert_eq!(issues, 0);
    println!(
        "{} questions, {} runnable labs checked",
        bank.len(),
        labs.len()
    );
    if let Some(dir) = env::args().nth(1) {
        if env::args().nth(2).as_deref() == Some("peers") {
            for (lang, file) in [
                ("Java", "Counter.java"),
                ("Erlang", "counter.erl"),
                ("Go", "counter.go"),
                ("Swift", "counter.swift"),
                ("Rust", "counter.rs"),
            ] {
                let example = data["peers"][lang][1]
                    .as_str()
                    .unwrap()
                    .replace("FIRST", "2")
                    .replace("SECOND", "5");
                fs::write(Path::new(&dir).join(file), example).unwrap();
            }
            return;
        }
        matrix::run(Path::new(&dir), &data, labs);
    }
}
