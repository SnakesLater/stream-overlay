The overlay listens on `127.0.0.1:8787` by default. `OVERLAY_LISTEN_ADDR`
may select another loopback IP and port for testing. Non-loopback addresses
are rejected. Twitch's registered OAuth callback remains explicitly
`http://localhost:8787/auth/twitch/callback`; changing the listener does not
change that registration. Begin authorization through `localhost`.

`/api/alert`, `/api/ttfx` and `/api/goals` require an `Authorization: Bearer` control token.
The server creates `.overlay-control-token.local` with mode 0600 on its first
launch. Keep it private and gitignored. Twitch credentials and refresh tokens
remain separate, server-side files; this token grants only local overlay control.

Use the helper so the token never appears in command arguments or terminal output:

```sh
python3 scripts/overlay-control.py alert '{"kind":"follow","channel":"Preview"}'
python3 scripts/overlay-control.py ttfx '{"target":"chat","effect":"print","text":"CHAT IS OPEN"}'
```

For a custom test listener, add `--url http://127.0.0.1:8790`. The helper reads
the private token from this checkout. Alternatively, a launcher can supply
`OVERLAY_CONTROL_TOKEN` containing at least 32 printable ASCII characters;
that value remains in server memory and the helper then needs the same value
in its environment. Never put either control or Twitch tokens in page URLs.

Browser POSTs and WebSocket connections also require a matching loopback Host
and Origin. Remote control requires an explicit authorization/proxy design.

Test alerts admit at most 64 queued entries and return HTTP 429 when full.
Each effect target admits one API job at a time; excess requests return 429.
API effects have a 60-second execution limit. Grid limits are 1–240 columns,
1–80 rows, at most 20,000 cells, and 1–60 FPS. Invalid values return HTTP 400.
These limits do not shorten the built-in ambient effects.

The browser still supports `?panel=` and `?preview=` without a token. They
select local views and previews without calling the mutation endpoints.

## Stream goals

The default targets are 10 subs and 1,000 Bits. Change one or both at
any time. Accepted integer ranges are 1–50 subs and 1–25,000 Bits. An
omitted target keeps its previous value. Changing targets preserves
contributions and leaders and redraws the board without a fake arrival.

```sh
python3 scripts/overlay-control.py goals '{"subs":15,"bits":1500}'
```

To **clear both totals and leaders** between streams, keeping the targets,
run the following command. This also retires queued goal animations from
the previous stream. You can include new targets in the same request.

```sh
python3 scripts/overlay-control.py goals '{"reset":true}'
```

The session lives in the owner-only, gitignored `.stream-goals.local.json`
in the server working directory. Keep this directory consistent between
launches. The file includes contributor IDs, display names, totals and
recent event IDs for deduplication. Anonymous contributions count toward
the goal without identifying a leader. Protect the file as private data.
The `gift` field in snapshots and the existing `panel=gift` pin now cover
all eligible subs. Test alerts and sample boards never add contributions.

## Transport

Modern browsers receive controls over SSE and raw frame/audio updates over a
separate WebSocket. Controls retain replay IDs for the most recent 1,024 events;
media keeps only the latest complete frame and its effect startup state.
Closing or hiding every media viewer stops decorative producers and FFT work.
The legacy `/events` stream remains available for older clients and diagnostics.
