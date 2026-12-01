# mombot
Mom Bot Development

## Release version

MomBot uses **version.revision.update**, initially **5.0.2**. The machine-readable authority is `source/mombot-version.json`. `version.py` keeps that manifest and the startup script's legacy major/minor variables consistent. The script combines major `5` with minor `0.2` to display `5.0.2`; the existing folder-location file remains `scripts/mombot5_0.1.cfg` across update releases so existing custom directory settings remain usable.

- `python3 version.py --check` verifies the startup declarations match the manifest.
- `python3 version.py --set 5.1.0` explicitly starts a different release line.
- `python3 version.py --bump` reserves the next update number.
- `python3 test-version.py` runs isolated numbering regressions.

Normal recompiles do not increment the version. `publish-mombot.sh` reserves the next update number and strictly recompiles the main startup script before producing a release. It copies the version manifest and matching main compiled script to the release/live trees. `sync-live.sh` also copies the manifest. A publish attempt that fails after reservation retains its number; gaps are allowed to avoid assigning a previously attempted version to a different build. `MOMBOT_REUSE_VERSION=1` is for deliberately repackaging the already reserved version, not publishing changed scripts under an old number. Git pushes to multiple remotes do not increment the version again. No Git hooks modify source or create commits implicitly.

The current initialization to 5.0.2 changes the source tree only. Publishing or syncing is a separate action; currently loaded scripts are not restarted by a version stamp.
