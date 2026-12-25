# Portfolio and project tracker

One-page CV with a live progress tracker for every project.

## Update progress

Open `projects.json`. Each project has a list of milestones:

```json
["Smoke-test the Alpaca paper connection", 0]
```

Change `0` to `1` when it is done and push. The percentage, the progress bar and the
overall average update by themselves: percent = done milestones / total milestones.

To add a project, copy an entry in `projects.json`. Set `"kind"` to `"open"` or `"private"`.
A private project has `"repo": null` and shows no link.

## Run locally

```bash
python3 -m http.server 8000
```

Open http://localhost:8000 (the page loads `projects.json`, so opening the file directly will not work).

## Deploy

Static site, no build step. Import this repo in Vercel with the framework set to Other.
