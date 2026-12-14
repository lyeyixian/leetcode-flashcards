# Home server setup

These files run the site on the home server ([deployment](../docs/architecture/deployment.md)). The web app and the Sync API are two containers in one Compose project. Tailscale Serve gives them one HTTPS address on the tailnet.

| File | Job |
|---|---|
| `compose.yaml` | The two containers, each bound to `127.0.0.1`, and the volume for the progress database |
| `.env.example` | The settings. Copy it to `.env` |
| `backup.sh` | Copies the database with `sqlite3 .backup` and keeps 14 copies |
| `systemd/*-pull.*` | Pulls the latest images every 15 minutes and restarts the containers that changed |
| `systemd/*-backup.*` | Runs `backup.sh` each day at 03:30 |

## One-time setup

Do these steps on the home server, as a user that can run `sudo`.

1. Install Docker with the Compose plugin, Tailscale and `sqlite3`.

2. Copy the files:

   ```sh
   sudo mkdir -p /opt/leetcode-flashcards
   sudo cp deploy/compose.yaml deploy/backup.sh /opt/leetcode-flashcards/
   sudo cp deploy/.env.example /opt/leetcode-flashcards/.env
   ```

3. In `/opt/leetcode-flashcards/.env`, set `OWNER_LOGIN` to your Tailscale login. To see it, run `tailscale whois $(tailscale ip -4)`.

4. Start the containers:

   ```sh
   cd /opt/leetcode-flashcards
   sudo docker compose pull
   sudo docker compose up -d
   ```

5. Send the site through Tailscale Serve. `/api` goes to the Sync API, and each other path goes to the web app:

   ```sh
   sudo tailscale serve --bg --set-path /api http://127.0.0.1:8787/api
   sudo tailscale serve --bg http://127.0.0.1:3000
   sudo tailscale serve status
   ```

6. Install the timers:

   ```sh
   sudo cp deploy/systemd/* /etc/systemd/system/
   sudo systemctl daemon-reload
   sudo systemctl enable --now leetcode-flashcards-pull.timer leetcode-flashcards-backup.timer
   ```

7. On the iPhone, turn on Tailscale, open the `ts.net` address in Safari, tap Share, then tap `Add to Home Screen`.

## Check that it works

- `https://<server>.<tailnet>.ts.net/api/docs` shows the API docs.
- From a device that is not signed in as the owner, `/api/state` returns `403`.

## Roll back

1. In `.env`, set `IMAGE_TAG` to the commit SHA of a good release.
2. Run `sudo docker compose up -d`.

To go back to the latest release, set `IMAGE_TAG=latest`.

## Restore a backup

1. Run `sudo docker compose stop api`.
2. Copy a file from `/var/backups/leetcode-flashcards/` over `progress.db` in the volume. To find the volume folder, run `docker volume inspect leetcode-flashcards-progress`.
3. Run `sudo docker compose start api`.
