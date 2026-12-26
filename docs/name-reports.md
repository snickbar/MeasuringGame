# Reports about players' names

On every leaderboard (Daily, Monthly, Survival, Rapid Fire) and on the results page of a game with other people, tapping a name opens a card with **Report this name** and **Hide this player**.

- **Hide** only changes what that phone shows ("Hidden player"). The list stays on the phone (`mg_hidden_players`, 200 at most). A board entry is matched by its id. A seat in a room gets a new id every game, so rooms also match by name. Tapping "Hidden player" shows the name again.
- **Report** adds one record to `reports/<yyyy-mm-dd>/<id>`: `n` name, `r` reason (`rude`, `private`, `pretend`, `other`), `w` where (`board` or `room`), `b` the board entry's id (boards only), `v` app version, `t` time. It never says who reported. The same name counts once a day per phone, ten a day at most.
- A report that cannot be sent (no connection, or the rules are not deployed yet) waits on the phone and is sent the next time the game starts.
- **Deploy the rules** (`firebase deploy --only database`) or reports are refused.

## Looking at them
1. Firebase console > Realtime Database > Data > `reports` > a day.
2. A bad name on a board: find the entry with that id (`b`) under `daily`, `monthly`, `survivalDays` or `rapidfireDays` and delete it.
3. A bad name the filter let through: add the word to the name screening in `index.html` (`NAME_BLOCK_WORDS`), which also hides it for everyone already using it.

Reports are deleted after 90 days by the daily job (`scripts/cleanup-old-data.mjs`).
