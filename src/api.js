// Talks to the Warcraft Logs v2 GraphQL API.
import { API } from './config.js';
import { getToken, signOut } from './auth.js';

const LIMIT = 'rateLimitData { limitPerHour pointsSpentThisHour pointsResetIn currentRequest }';

export const REPORT_META = `query($code: String!) { ${LIMIT}
  reportData { report(code: $code, allowUnlisted: true) {
    code title startTime endTime revision segments visibility
    archiveStatus { isArchived isAccessible }
  } } }`;

export const REPORT_BODY = `query($code: String!) { ${LIMIT}
  reportData { report(code: $code, allowUnlisted: true) {
    fights {
      id name encounterID originalEncounterID startTime endTime kill completeRaid inProgress
      bossPercentage fightPercentage friendlyPlayers
      enemyNPCs { id gameID instanceCount }
      dungeonPulls { id }
    }
    masterData { lang
      actors { id name type subType server petOwner gameID icon }
      abilities { gameID name icon type }
    }
  } } }`;

export const EVENTS = `query($code: String!, $ids: [Int], $start: Float, $end: Float, $type: EventDataType, $side: HostilityType, $filter: String) { ${LIMIT}
  reportData { report(code: $code, allowUnlisted: true) {
    events(fightIDs: $ids, startTime: $start, endTime: $end, dataType: $type, hostilityType: $side, filterExpression: $filter, limit: 10000) {
      data nextPageTimestamp
    }
  } } }`;

// The first few hits on one boss: enough to know when it joined the fight.
export const firstHitsQuery = jobs => `query($code: String!) { ${LIMIT}
  reportData { report(code: $code, allowUnlisted: true) {
    ${jobs.map((j, i) => `h${i}: events(fightIDs: [${+j.fight}], targetID: ${+j.target}, startTime: ${+j.start}, endTime: ${+j.end}, dataType: DamageDone, limit: 100) { data nextPageTimestamp }`).join('\n    ')}
  } } }`;

export const points = { spent: 0, hour: null, limit: null, resetIn: null };

export async function gql(query, variables) {
  let res;
  try {
    res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ query, variables }),
    });
  } catch { throw new Error('Could not reach Warcraft Logs. Check your connection and try again.'); }
  if (res.status === 401) {
    signOut();
    throw new Error('Warcraft Logs answered 401. Check that your API key is opted in to the rate-limit system on your forever.warcraftlogs.com profile (Web API section), then sign in again. An expired sign-in also gives a 401.');
  }
  if (res.status === 429) throw new Error('You have used all your API points for this hour. Wait for the reset and try again.');
  if (!res.ok) throw new Error(`Warcraft Logs answered with error ${res.status}. Try again in a minute.`);
  const json = await res.json();
  if (json.errors?.length) throw new Error('Warcraft Logs: ' + json.errors.map(e => e.message).join('; '));
  const r = json.data.rateLimitData;
  if (r) {
    points.spent += Number(r.currentRequest?.total) || 0;
    points.hour = r.pointsSpentThisHour; points.limit = r.limitPerHour; points.resetIn = r.pointsResetIn;
  }
  return json.data;
}

export async function allEvents(vars, onPage) {
  const out = [];
  let start = vars.start;
  for (;;) {
    const page = (await gql(EVENTS, { ...vars, start })).reportData.report.events;
    for (const e of page.data) out.push(e);
    onPage?.(out.length);
    const next = page.nextPageTimestamp;
    if (next == null) return out;
    if (next <= start) throw new Error('Warcraft Logs paging did not move forward, so the data would be incomplete.');
    start = next;
  }
}

// Which players Warcraft Logs counts as tanks, healers and damage dealers.
export const PLAYER_ROLES = `query($code: String!, $ids: [Int]) { ${LIMIT} reportData { report(code: $code) { playerDetails(fightIDs: $ids) } } }`;
