import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToString } from 'react-dom/server';
import ts from 'typescript';

const nodeRequire = createRequire(import.meta.url);

function clientFixture(server = false) {
  const data = new Map(), events = new EventTarget(), classes = new Set();
  const state = { effects: [], stores: [], systemDark: false, storageReads: 0 };
  const storage = {
    getItem(key) { state.storageReads++; if (server) throw Error('SSR must not read browser storage'); return data.get(key) ?? null; },
    setItem(key, value) { data.set(key, String(value)); storage[key] = String(value); },
    removeItem(key) { data.delete(key); delete storage[key]; },
  };
  const root = { dir: 'ltr', lang: 'tr', classList: { add: value => classes.add(value), remove: value => classes.delete(value), contains: value => classes.has(value) } };
  const window = { addEventListener: events.addEventListener.bind(events), removeEventListener: events.removeEventListener.bind(events),
    dispatchEvent: events.dispatchEvent.bind(events), matchMedia: () => ({ matches: state.systemDark }) };
  const hooks = { ...React,
    useMemo: factory => factory(), useCallback: callback => callback,
    useEffect: effect => state.effects.push(effect),
    useSyncExternalStore: (subscribe, getSnapshot, getServerSnapshot) => {
      state.stores.push({ subscribe, getSnapshot, getServerSnapshot });
      return getSnapshot();
    },
  };
  const cache = new Map();
  function load(file) {
    file = path.resolve(file);
    if (!path.extname(file)) file += fs.existsSync(file + '.ts') ? '.ts' : '.tsx';
    if (cache.has(file)) return cache.get(file).exports;
    const record = { exports: {} }; cache.set(file, record);
    const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    }).outputText;
    const requireMock = name => {
      if (name === 'react') return server ? React : hooks;
      if (name === 'react/jsx-runtime') return nodeRequire(name);
      if (name.startsWith('@/')) return load(name.slice(2));
      if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name));
      throw Error('Unexpected client test import: ' + name);
    };
    vm.runInNewContext(source, { exports: record.exports, module: record, require: requireMock,
      localStorage: storage, window, document: { documentElement: root }, Event });
    return record.exports;
  }
  return { load, storage, state, root, window };
}

test('browser-backed hooks provide stable SSR placeholders without reading localStorage', () => {
  const f = clientFixture(true);
  const browser = f.load('hooks/use-browser-state.ts');
  const theme = f.load('hooks/use-theme.tsx');
  function Probe() {
    const user = browser.useStoredUser();
    const hydrated = browser.useHydrated();
    const { isDark } = theme.useTheme();
    return React.createElement('span', null, `${user === null}:${hydrated}:${isDark}`);
  }
  assert.equal(renderToString(React.createElement(Probe)), '<span>true:false:false</span>');
  assert.equal(f.state.storageReads, 0);
});

test('cached user projection preserves string IDs and existing display fields', () => {
  const f = clientFixture();
  f.storage.setItem('user', JSON.stringify({ id: '9007199254740993', name: 'Synthetic Demo', role: 'DOCTOR',
    email: 'demo@example.invalid', tc_no: '00000000001', hospital: 'Synthetic Hospital', city: 'Synthetic City', brans: 'Synthetic Specialty' }));
  const { useStoredUser } = f.load('hooks/use-browser-state.ts');
  const user = useStoredUser();
  assert.equal(user.id, '9007199254740993'); assert.equal(user.name, 'Synthetic Demo');
  assert.equal(user.role, 'DOCTOR'); assert.equal(user.hospital, 'Synthetic Hospital'); assert.equal(user.brans, 'Synthetic Specialty');
  f.storage.removeItem('user'); assert.equal(useStoredUser(), null);
});

test('hydration and storage snapshots agree with their server fallbacks', () => {
  const f = clientFixture(); const browser = f.load('hooks/use-browser-state.ts');
  assert.equal(browser.useHydrated(), true); assert.equal(f.state.stores[0].getServerSnapshot(), false);
  assert.equal(browser.useBrowserStorage('userLocation'), null); assert.equal(f.state.stores[1].getServerSnapshot(), null);
  f.storage.setItem('userLocation', '[41,29]'); assert.equal(f.state.stores[1].getSnapshot(), '[41,29]');
  assert.equal(typeof f.state.stores[1].subscribe(() => {}), 'function');
});

test('language changes preserve translations, persistence, direction and subscriber cleanup', () => {
  const f = clientFixture(); const { LanguageProvider } = f.load('context/LanguageContext.tsx');
  let provider = LanguageProvider({ children: null });
  assert.equal(provider.props.value.locale, 'tr'); assert.equal(provider.props.value.t('kapat'), 'Kapat');
  let notified = 0; const cleanup = f.state.stores[0].subscribe(() => notified++);
  provider.props.value.setLocale('ar'); assert.equal(f.storage.getItem('app_lang'), 'ar'); assert.equal(f.root.dir, 'rtl');
  provider = LanguageProvider({ children: null }); assert.equal(provider.props.value.t('kapat'), 'إغلاق');
  for (const effect of f.state.effects.splice(0)) effect(); assert.equal(f.root.lang, 'ar'); assert.equal(f.root.dir, 'rtl');
  provider.props.value.setLocale('en'); provider = LanguageProvider({ children: null });
  assert.equal(provider.props.value.t('kapat'), 'Close'); assert.equal(f.root.dir, 'ltr');
  assert.equal(provider.props.value.t('synthetic-missing-key'), 'synthetic-missing-key');
  assert.equal(notified, 2); cleanup(); provider.props.value.setLocale('tr'); assert.equal(notified, 2);
});

test('theme reads stored/system preferences and toggles the same DOM class and storage value', () => {
  const f = clientFixture(); f.state.systemDark = true;
  const { useTheme } = f.load('hooks/use-theme.tsx');
  let theme = useTheme(); assert.equal(theme.isDark, true);
  for (const effect of f.state.effects.splice(0)) effect(); assert.equal(f.root.classList.contains('dark'), true);
  let notified = 0; const cleanup = f.state.stores[0].subscribe(() => notified++);
  theme.toggleTheme(); assert.equal(f.storage.getItem('theme'), 'light'); assert.equal(f.root.classList.contains('dark'), false);
  theme = useTheme(); assert.equal(theme.isDark, false); theme.toggleTheme();
  assert.equal(f.storage.getItem('theme'), 'dark'); assert.equal(f.root.classList.contains('dark'), true);
  assert.equal(notified, 2); cleanup();
});
