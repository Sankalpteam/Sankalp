/**
 * Check the live status label for every core tool on the web.
 *
 * Run: node scripts/test_stream_tool_labels.js
 *
 * The server sends the tool name; the label comes from that tool's own file
 * under web/users/home/stream/tools/. No stage keyword chooses the words.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const streamDir = path.join(__dirname, '..', 'web/users/home/stream');
const toolsDir = path.join(streamDir, 'tools');

const EXPECTED = {
  search_web: 'Searching the web…',
  web_fetch_page: 'Reading example.com…',
  calculator: 'Using the calculator…',
  festival_lookup: 'Checking the festival calendar…',
  current_time: 'Checking the time…',
  unit_convert: 'Converting the units…',
  date_calc: 'Working out the date…',
  finance_calc: 'Working out the numbers…',
  weather: 'Checking the weather…'
};

let failures = 0;

function check(label, condition, detail) {
  if (condition) {
    console.log(`  ok   ${label}`);
  } else {
    failures += 1;
    console.log(`  BUG  ${label}${detail ? ` - ${detail}` : ''}`);
  }
}

const window = {};
const context = { window, console };

vm.runInNewContext(fs.readFileSync(path.join(streamDir, 'stream.js'), 'utf8'), context);

for (const name of fs.readdirSync(toolsDir).filter(file => file.endsWith('.js')).sort()) {
  vm.runInNewContext(fs.readFileSync(path.join(toolsDir, name), 'utf8'), context);
}

const stream = window.SankalpVibeStream;
const tools = window.SankalpVibeStreamTools || {};

check('stream module publishes labelFor', Boolean(stream && typeof stream.labelFor === 'function'));

for (const [tool, expected] of Object.entries(EXPECTED)) {
  check(`${tool} has its own label file`, Object.prototype.hasOwnProperty.call(tools, tool));
  const label = stream.labelFor({
    type: 'status',
    stage: 'working',
    tool,
    site: 'example.com'
  });
  check(`${tool} label`, label === expected, `got ${JSON.stringify(label)}`);
}

check(
  'web_fetch_page without a site says the page',
  stream.labelFor({ tool: 'web_fetch_page', stage: 'reading', site: '' }) ===
    'Reading the page…'
);
check(
  'calculator never says searching',
  stream.labelFor({ tool: 'calculator', stage: 'searching' }) ===
    'Using the calculator…'
);
check(
  'tool name wins over stage',
  stream.labelFor({ tool: 'weather', stage: 'searching' }) === 'Checking the weather…'
);
check(
  'unknown tool falls back to Thinking',
  stream.labelFor({ stage: 'thinking' }) === 'Thinking…'
);

if (failures) {
  console.log(`\n${failures} stream tool label check(s) failed.`);
  process.exit(1);
}

console.log('\nAll stream tool labels pass.');
