import { prepareCredentials } from './credentials.mjs';
try {
  console.log('Private demonstration credentials prepared offline at: ' + prepareCredentials());
  console.log('No credential values were printed. No database accounts have been created yet.');
} catch {
  console.error('Credential preparation stopped; existing files were preserved and values withheld.');
  process.exitCode = 1;
}
