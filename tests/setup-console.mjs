import {Console} from 'node:console';
// Keep diagnostic UTF-8 output off node:test's stdout binary result transport.
// Node 22 can otherwise fail to deserialize concurrent Chinese ASR logs.
// Assertions and the TAP reporter still use the standard test runner.
globalThis.console=new Console({stdout:process.stderr,stderr:process.stderr});
