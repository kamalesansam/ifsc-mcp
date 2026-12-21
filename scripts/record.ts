// Plays every session in tests/sessions to the server and writes its replies over the recorded
// ones. Run it after a change to the replies that is meant, and read the diff before committing:
//
//   npm run record

import { writeFile } from "node:fs/promises";
import { play, readSession, sessionNames, SESSIONS } from "../tests/sessions.ts";

for (const name of sessionNames()) {
  const session = await play(readSession(name));
  await writeFile(new URL(`${name}.json`, SESSIONS), `${JSON.stringify(session, null, 2)}\n`);
  console.log(`${name}: ${session.exchanges.length} messages`);
}
