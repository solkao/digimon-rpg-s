import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Shield, Heart, Zap, Sparkles, Flame, Swords, Backpack, BookOpen,
  Dices, Plus, Minus, Trash2, Download, Upload, Copy, Check, Cloud,
  CloudOff, RefreshCw, Moon, Sun, ChevronDown, ChevronUp, Info,
  AlertTriangle, User, Cpu, RotateCcw, X, FolderOpen, Coins,
  Activity, ShieldAlert, Lock, Search, Camera, Database, ShoppingBag,
  Dna, Skull, CheckCircle2, Image as ImageIcon, Link as LinkIcon,
  LogIn, LogOut, Mail, KeyRound, Users, Crown, Eye, ArrowLeft,
  Send, MessageSquare, Map as MapIcon, LayoutGrid, Ruler, Move,
  Unlock, Maximize2, Minimize2, ZoomIn, ZoomOut, UserPlus,
  PanelRightClose, PanelRightOpen, FileText, Layers, Pencil,
  EyeOff, Crosshair, BookMarked, Paintbrush, Eraser
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  signInWithCustomToken,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore, collection, doc, setDoc, getDoc, updateDoc, deleteDoc,
  onSnapshot, query, where, arrayUnion, arrayRemove
} from 'firebase/firestore';

// ============================================================================
// CONFIGURAÇÃO DO FIREBASE (FORA DO COMPONENTE)
// ============================================================================
const DEFAULT_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyCHOYkVTPGTQZHVKhHuNhSfjMnJSbEGJ8A',
  authDomain: 'digimon-rpg-s.firebaseapp.com',
  projectId: 'digimon-rpg-s',
  storageBucket: 'digimon-rpg-s.firebasestorage.app',
  messagingSenderId: '954075072479',
  appId: '1:954075072479:web:6fbf0b4af6184d6deb666a'
};

let firebaseApp = null;
let auth = null;
let db = null;
const appId = typeof __app_id !== 'undefined' ? __app_id : 'digimon-rpg-s';
const LOCAL_SHEETS_KEY = 'digimon_rpg_s_local_sheets_v1';
const LOCAL_DICE3D_KEY = 'digimon_rpg_s_dice3d_enabled_v1';

try {
  const firebaseConfig =
    typeof __firebase_config !== 'undefined' && __firebase_config
      ? JSON.parse(__firebase_config)
      : DEFAULT_FIREBASE_CONFIG;
  firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
  auth = getAuth(firebaseApp);
  db = getFirestore(firebaseApp);
} catch (err) {
  console.warn('Firebase não inicializado (modo sessão local ativo):', err);
}

// Remove campos undefined para evitar rejeição no Firestore
const sanitizeForFirestore = (obj) => JSON.parse(JSON.stringify(obj));

// Gera código curto e legível para convite de Mesa (ex.: DIGI-7K9P2A)
const generateInviteCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'DIGI-';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
};

// Mensagens amigáveis para códigos de erro do Firebase Auth
const translateAuthError = (code) => {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'E-mail ou senha incorretos.';
    case 'auth/email-already-in-use':
      return 'Este e-mail já está cadastrado. Tente entrar ou recuperar a senha.';
    case 'auth/weak-password':
      return 'A senha precisa ter pelo menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'Digite um endereço de e-mail válido.';
    case 'auth/too-many-requests':
      return 'Muitas tentativas seguidas. Aguarde um instante e tente novamente.';
    case 'auth/popup-closed-by-user':
      return 'A janela do Google foi fechada antes de concluir o login.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou o pop-up do Google. Permita pop-ups para este site e tente novamente.';
    case 'auth/unauthorized-domain':
      return 'Domínio ainda não autorizado no Firebase (Authentication → Configurações → Domínios autorizados).';
    case 'auth/operation-not-allowed':
      return 'Este método de login não está ativado no Firebase Authentication.';
    default:
      return 'Não foi possível concluir a autenticação. Verifique sua conexão e tente novamente.';
  }
};

// ============================================================================
// LINKS CSV PÚBLICOS DA PLANILHA "FICHA OFICIAL" (SINCRONIZAÇÃO AO VIVO)
// ============================================================================
const DEFAULT_SHEET_URLS = [
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTOM2sRXM7WEJ-YrHE36_oIt2DDO1FeKYujLcQ90p11f7BpZcp1mPwTr91uFbGQRD3XHi17GOIF8zTD/pub?gid=1965746153&single=true&output=csv',
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTOM2sRXM7WEJ-YrHE36_oIt2DDO1FeKYujLcQ90p11f7BpZcp1mPwTr91uFbGQRD3XHi17GOIF8zTD/pub?gid=562003662&single=true&output=csv',
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTOM2sRXM7WEJ-YrHE36_oIt2DDO1FeKYujLcQ90p11f7BpZcp1mPwTr91uFbGQRD3XHi17GOIF8zTD/pub?gid=1976393125&single=true&output=csv',
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTOM2sRXM7WEJ-YrHE36_oIt2DDO1FeKYujLcQ90p11f7BpZcp1mPwTr91uFbGQRD3XHi17GOIF8zTD/pub?gid=619690648&single=true&output=csv',
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTOM2sRXM7WEJ-YrHE36_oIt2DDO1FeKYujLcQ90p11f7BpZcp1mPwTr91uFbGQRD3XHi17GOIF8zTD/pub?gid=654967854&single=true&output=csv',
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTOM2sRXM7WEJ-YrHE36_oIt2DDO1FeKYujLcQ90p11f7BpZcp1mPwTr91uFbGQRD3XHi17GOIF8zTD/pub?gid=767673676&single=true&output=csv',
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTOM2sRXM7WEJ-YrHE36_oIt2DDO1FeKYujLcQ90p11f7BpZcp1mPwTr91uFbGQRD3XHi17GOIF8zTD/pub?gid=1728275770&single=true&output=csv',
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTOM2sRXM7WEJ-YrHE36_oIt2DDO1FeKYujLcQ90p11f7BpZcp1mPwTr91uFbGQRD3XHi17GOIF8zTD/pub?gid=2106045992&single=true&output=csv',
  'https://docs.google.com/spreadsheets/d/e/2PACX-1vTOM2sRXM7WEJ-YrHE36_oIt2DDO1FeKYujLcQ90p11f7BpZcp1mPwTr91uFbGQRD3XHi17GOIF8zTD/pub?gid=462220116&single=true&output=csv'
];

// ============================================================================
// PLANILHA OFICIAL DO BESTIÁRIO (SINCRONIZAÇÃO AO VIVO POR ESTÁGIO)
// ============================================================================
const BESTIARY_SPREADSHEET_ID = '1w0BaEP7nBwzkkp-o0OMYQPmbL1na6w1Y3pkIfIDTk2Q';
const BESTIARY_TABS = [
  { sheet: 'BEBE', label: 'Bebê', defaultSize: 1 },
  { sheet: 'ROOKIE', label: 'Rookie', defaultSize: 1 },
  { sheet: 'CHAMPEON', label: 'Champion', defaultSize: 1 },
  { sheet: 'ULTIMATE', label: 'Ultimate', defaultSize: 2 },
  { sheet: 'MEGA', label: 'Mega', defaultSize: 2 }
];

// ============================================================================
// PARSER CSV RFC-4180 & AUTO-CLASSIFICADOR INTELIGENTE DE ABAS
// ============================================================================
const normalizeText = (str) =>
  String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();

const parseCSV = (text) => {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const clean = String(text || '').replace(/^\uFEFF/, '');

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c !== ''));
};

const parseNum = (val, fallback = 0) => {
  const m = String(val ?? '').replace(',', '.').match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : fallback;
};

const inferAttrFromFormula = (formula) => {
  const f = normalizeText(formula);
  if (f.includes('ESPIRIT') || f.includes('ESP')) return 'espirito';
  if (f.includes('AGIL') || f.includes('AGI')) return 'agilidade';
  if (f.includes('RESIST') || f.includes('RES')) return 'resistencia';
  return 'forca';
};

const extractDiceFromFormula = (formula) => {
  const m = String(formula || '').match(/(\d+d\d+)/i);
  return m ? m[1].toLowerCase() : String(formula || '1d6').trim();
};

const buildAttacksFromRow = (row, startIdx, count, defaultElement) => {
  const attacks = [];
  for (let i = 0; i < count; i++) {
    const base = startIdx + i * 5;
    const name = (row[base] || '').trim();
    if (!name) continue;
    const rawDamage = (row[base + 1] || '1d6').trim();
    const rawCost = (row[base + 2] || '0').trim();
    const action = (row[base + 3] || 'Padrão').trim();
    const desc = (row[base + 4] || '').trim();
    attacks.push({
      id: `atk-${i}-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      name,
      dice: extractDiceFromFormula(rawDamage),
      rawDamage,
      attr: inferAttrFromFormula(rawDamage),
      pvin: parseNum(rawCost, 0),
      element: defaultElement || 'Neutro',
      action,
      desc
    });
  }
  return attacks;
};

const isValidImageUrl = (url) => {
  const u = String(url || '').trim();
  return u.startsWith('http://') || u.startsWith('https://') || u.startsWith('data:image/');
};

const classifyAndParseCSV = (csvText, sourceUrl = '') => {
  const rows = parseCSV(csvText);
  if (rows.length === 0) return null;

  const firstRowNorm = rows[0].map(normalizeText);
  const headerJoin = firstRowNorm.join(' | ');
  const colCount = Math.max(...rows.slice(0, 5).map((r) => r.length));
  const effectiveColCount = Math.max(
    ...rows.slice(0, 5).map((r) => {
      let last = r.length - 1;
      while (last >= 0 && r[last] === '') last--;
      return last + 1;
    })
  );

  // 0. DETECÇÃO DIRETA POR GID: CONDIÇÕES (sem linha de cabeçalho — 1ª linha já é dado real)
  if (String(sourceUrl || '').includes('gid=462220116')) {
    const firstIsHeader = ['NOME', 'CONDICAO', 'CONDICOES', 'STATUS'].includes(firstRowNorm[0]);
    const startIdx = firstIsHeader ? 1 : 0;
    const items = rows.slice(startIdx).filter((r) => r[0]).map((r, i) => ({
      id: `cond-${i}-${normalizeText(r[0]).slice(0, 16)}`,
      name: r[0],
      desc: r[1] || ''
    }));
    return { key: 'condicoes', items };
  }

  // 1. JOGRESS: cabeçalho contém FUSAO ou PV MAX
  if (headerJoin.includes('FUSAO') || headerJoin.includes('PV MAX')) {
    const items = rows.slice(1).filter((r) => r[0]).map((r, i) => ({
      id: `jogress-${i}-${normalizeText(r[0])}`,
      name: r[0],
      photo: isValidImageUrl(r[1]) ? r[1] : '',
      fusion: r[2] || '',
      element: r[3] || 'Neutro',
      type: r[4] || 'Vacina',
      hpMax: parseNum(r[5], 120),
      attrs: {
        forca: parseNum(r[6], 6),
        espirito: parseNum(r[7], 6),
        agilidade: parseNum(r[8], 6),
        resistencia: parseNum(r[9], 6)
      },
      speed: parseNum(r[10], 12),
      attacks: buildAttacksFromRow(r, 11, 3, r[3] || 'Neutro'),
      passiveName: r[26] || '',
      passiveDesc: r[27] || ''
    }));
    return { key: 'jogress', items };
  }

  // 2. BURST: cabeçalho contém FORMA e PVT (ou >=25 cols com PVT)
  if ((headerJoin.includes('FORMA') && headerJoin.includes('PVT')) || (colCount >= 25 && headerJoin.includes('PVT'))) {
    const items = rows.slice(1).filter((r) => r[0]).map((r, i) => ({
      id: `burst-${i}-${normalizeText(r[0])}`,
      name: r[0],
      photo: isValidImageUrl(r[1]) ? r[1] : '',
      baseForm: r[2] || '',
      element: r[3] || 'Neutro',
      type: r[4] || 'Vacina',
      pvt: parseNum(r[5], 100),
      bonus: {
        forca: parseNum(r[6], 9),
        espirito: parseNum(r[7], 9),
        agilidade: parseNum(r[8], 9),
        resistencia: parseNum(r[9], 9)
      },
      speed: parseNum(r[10], 12),
      attacks: buildAttacksFromRow(r, 11, 3, r[3] || 'Neutro'),
      passiveName: r[26] || '',
      passiveDesc: r[27] || ''
    }));
    return { key: 'burst', items };
  }

  // 3. ARMOR: cabeçalho contém PVT e (DIGIM ou ARMOR ou FORCA sem ATAQUE 03)
  if (
    headerJoin.includes('PVT') &&
    (headerJoin.includes('DIGIM') || headerJoin.includes('ARMOR') || (headerJoin.includes('FORCA') && !headerJoin.includes('ATAQUE 03')))
  ) {
    const items = rows.slice(1).filter((r) => r[0]).map((r, i) => ({
      id: `armor-${i}-${normalizeText(r[0])}`,
      name: r[0],
      photo: isValidImageUrl(r[1]) ? r[1] : '',
      digimental: r[2] || 'Coragem',
      element: r[3] || 'Fogo',
      type: r[4] || 'Livre',
      pvt: parseNum(r[5], 40),
      bonus: {
        forca: parseNum(r[6], 0),
        espirito: parseNum(r[7], 0),
        agilidade: parseNum(r[8], 0),
        resistencia: parseNum(r[9], 0)
      },
      attacks: buildAttacksFromRow(r, 10, 2, r[3] || 'Fogo'),
      passiveName: r[20] || '',
      passiveDesc: r[21] || ''
    }));
    return { key: 'armor', items };
  }

  // 4. DIGIMONS: cabeçalho contém NOME, ELEMENTO, TIPO, ATAQUE 01
  if (
    headerJoin.includes('NOME') &&
    headerJoin.includes('ELEMENTO') &&
    headerJoin.includes('TIPO') &&
    headerJoin.includes('ATAQUE')
  ) {
    const items = rows.slice(1).filter((r) => r[0]).map((r, i) => ({
      id: `digi-${i}-${normalizeText(r[0])}`,
      name: r[0],
      photo: isValidImageUrl(r[1]) ? r[1] : '',
      element: r[2] || 'Neutro',
      type: r[3] || 'Vacina',
      attacks: buildAttacksFromRow(r, 4, 3, r[2] || 'Neutro')
    }));
    return { key: 'digimons', items };
  }

  // 5. PODERES: 4 colunas onde a 2ª coluna tem PVin/Variável ou cabeçalho CUSTO/ACAO
  const sampleCol1 = rows.slice(0, 5).map((r) => normalizeText(r[1] || '')).join(' ');
  if (
    colCount >= 4 &&
    (headerJoin.includes('CUSTO') || headerJoin.includes('ACAO') || sampleCol1.includes('PVIN') || sampleCol1.includes('VARIAV'))
  ) {
    const startIdx = (firstRowNorm[0]?.includes('NOME') || firstRowNorm[1]?.includes('CUSTO')) ? 1 : 0;
    const items = rows.slice(startIdx).filter((r) => r[0]).map((r, i) => {
      const rawCost = r[1] || '0';
      const isVar = normalizeText(rawCost).includes('VARIAV');
      return {
        id: `pow-${i}-${normalizeText(r[0])}`,
        name: r[0],
        cost: isVar ? 0 : parseNum(rawCost, 0),
        rawCost,
        variableCost: isVar,
        action: r[2] || 'Padrão',
        desc: r[3] || ''
      };
    });
    return { key: 'poderes', items };
  }

  // 6. ITENS: 3 a 5 colunas onde 2ª é número (espaço) e 3ª é número/Bits (preço)
  const checkRow = (firstRowNorm[0]?.includes('NOME') || firstRowNorm[0]?.includes('ITEM')) ? rows[1] : rows[0];
  if (
    colCount >= 3 && colCount <= 5 &&
    checkRow &&
    /^\d+([.,]\d+)?$/.test(String(checkRow[1] || '').trim()) &&
    /\d+/.test(String(checkRow[2] || '').trim())
  ) {
    const startIdx = (firstRowNorm[0]?.includes('NOME') || firstRowNorm[0]?.includes('ITEM')) ? 1 : 0;
    const items = rows.slice(startIdx).filter((r) => r[0]).map((r, i) => ({
      id: `item-${i}-${normalizeText(r[0])}`,
      name: r[0],
      space: parseNum(r[1], 1),
      price: parseNum(r[2], 0),
      category: r[4] ? r[3] : (normalizeText(r[0]).includes('PLUG') ? 'Plug-in' : 'Consumível'),
      desc: r[4] || r[3] || ''
    }));
    return { key: 'itens', items };
  }

  // 7, 8, 9. TABELAS DE 2 COLUNAS (Arquétipos, Condições ou Passivas)
  if (effectiveColCount === 2 || colCount === 2 || (rows[0].length >= 2 && rows.every((r) => r.length <= 3))) {
    const allNames = rows.map((r) => normalizeText(r[0])).join(' ');
    const isExplicitHeader = [
      'NOME', 'ARQUETIPO', 'ARQUETIPOS', 'CONDICAO', 'CONDICOES', 'PASSIVA', 'PASSIVAS'
    ].includes(firstRowNorm[0]);
    const startIdx = isExplicitHeader ? 1 : 0;

    if (
      allNames.includes('GENIO') || allNames.includes('ATLETA') || allNames.includes('REBELDE') ||
      allNames.includes('LIDER') || allNames.includes('HERDEIRO') || allNames.includes('ESTRATEGISTA')
    ) {
      const items = rows.slice(startIdx).filter((r) => r[0]).map((r, i) => ({
        id: `arq-${i}-${normalizeText(r[0]).slice(0, 12)}`,
        name: r[0],
        desc: r[1] || ''
      }));
      return { key: 'arquetipos', items };
    }

    if (
      allNames.includes('QUEIMADO') || allNames.includes('ENVENENADO') || allNames.includes('SANGRANDO') ||
      allNames.includes('ATORDOADO') || allNames.includes('CORROMPIDO') || allNames.includes('PARALISADO') ||
      allNames.includes('VULNERAVEL') || allNames.includes('CEGO') || allNames.includes('ASSUSTADO') ||
      allNames.includes('ENRAIZADO') || allNames.includes('CONGELADO')
    ) {
      const items = rows.slice(startIdx).filter((r) => r[0]).map((r, i) => ({
        id: `cond-${i}-${normalizeText(r[0]).slice(0, 16)}`,
        name: r[0],
        desc: r[1] || ''
      }));
      return { key: 'condicoes', items };
    }

    const items = rows.slice(startIdx).filter((r) => r[0]).map((r, i) => ({
      id: `pass-${i}-${normalizeText(r[0]).slice(0, 12)}`,
      name: r[0],
      desc: r[1] || ''
    }));
    return { key: 'passivas', items };
  }

  return null;
};

// Parser resiliente para os cards do Bestiário Oficial (suporta 1, 2, 3+ ataques empilhados ou lado a lado)
const parseBestiarySheetCSV = (csvText, stageLabel = 'Rookie', defaultSize = 1) => {
  const rows = parseCSV(csvText);
  if (rows.length === 0) return [];

  // Encontra as linhas de cabeçalho de cada ficha/card de criatura (onde aparece ARMADURA)
  const cardStarts = [];
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    let hasArmadura = false;
    for (let c = 8; c < Math.min(row.length, 26); c++) {
      if (normalizeText(row[c]) === 'ARMADURA') {
        hasArmadura = true;
        break;
      }
    }
    if (hasArmadura) cardStarts.push(r);
  }

  const creatures = [];

  const nextNonEmptyRight = (row, startCol, maxSpan = 10, stopLabels = []) => {
    if (!row) return '';
    for (let c = startCol + 1; c <= Math.min(row.length - 1, startCol + maxSpan); c++) {
      const val = String(row[c] || '').trim();
      if (!val) continue;
      const n = normalizeText(val);
      if (stopLabels.some((lbl) => n.startsWith(lbl))) return '';
      return val;
    }
    return '';
  };

  const firstNonEmptyBelow = (startRow, endRow, colStart, colEnd, predicate = null) => {
    for (let r = startRow; r <= endRow; r++) {
      const row = rows[r];
      if (!row) continue;
      for (let c = colStart; c <= Math.min(row.length - 1, colEnd); c++) {
        const val = String(row[c] || '').trim();
        if (!val) continue;
        if (predicate && !predicate(val)) continue;
        return val;
      }
    }
    return '';
  };

  const isNoiseTitle = (str) => {
    const s = String(str || '').trim();
    if (!s || s.length > 72) return true;
    const n = normalizeText(s);
    if (['ROLAGEM', 'DANO', 'RECARGA', 'ACAO', 'PADRAO', 'BONUS', 'REACAO', 'LIVRE', 'MOVIMENTO', 'EXPECIFICACOES', 'ESPECIFICACOES', 'ARMADURA'].includes(n)) return true;
    if (/^\d*d\d+/i.test(s.replace(/\s+/g, ''))) return true;
    if (/^[+-]?\d+$/.test(s)) return true;
    if (/^[-–—]+$/.test(s)) return true;
    return false;
  };

  for (let idx = 0; idx < cardStarts.length; idx++) {
    const r0 = cardStarts[idx];
    const rEnd = Math.min(
      rows.length - 1,
      idx + 1 < cardStarts.length ? cardStarts[idx + 1] - 1 : r0 + 25
    );

    // Nome da criatura nas colunas A..J (0..9) da linha r0
    let name = '';
    for (let c = 0; c < Math.min(10, rows[r0].length); c++) {
      const val = String(rows[r0][c] || '').trim();
      if (val) {
        name = val;
        break;
      }
    }
    const nameNorm = normalizeText(name);
    if (!name || nameNorm === 'NOME' || nameNorm.startsWith('MODELO')) continue;

    // Metadados padrão
    let element = 'Neutro';
    let type = 'Vírus';
    let nd = '1';
    let proficiency = '+2';
    let armor = 12;
    let hpMax = 30;
    let xp = '';
    let speed = '9m';
    let cd = 12;
    let atkBonus = 2;
    let skillBonus = 2;
    const attrs = { forca: 0, espirito: 0, agilidade: 0, resistencia: 0 };

    // Coluna de ARMADURA (NUNCA invadir armCol + 3, que já é a coluna W de Rolagem!)
    let armCol = 19;
    for (let c = 8; c < Math.min(rows[r0].length, 25); c++) {
      if (normalizeText(rows[r0][c]) === 'ARMADURA') {
        armCol = c;
        break;
      }
    }
    const armRaw = firstNonEmptyBelow(
      r0 + 1,
      Math.min(rEnd, r0 + 5),
      armCol,
      armCol + 2,
      (v) => /^\d{1,3}$/.test(v.trim())
    );
    if (armRaw) armor = parseNum(armRaw, 12);

    // Varre bloco esquerdo/central do card (cols 0..22)
    for (let r = r0; r <= rEnd; r++) {
      const row = rows[r];
      if (!row) continue;
      for (let c = 0; c < Math.min(row.length, 23); c++) {
        const rawCell = String(row[c] || '').trim();
        const cellNorm = normalizeText(rawCell);
        if (!cellNorm) continue;

        if (cellNorm.startsWith('ELEMENTO')) {
          const inlineVal = rawCell.includes(':') ? rawCell.split(':').slice(1).join(':').trim() : '';
          const v = inlineVal || nextNonEmptyRight(row, c, 8, ['ARMADURA', 'ROLAGEM']);
          if (v) element = v;
        } else if (cellNorm === 'TIPO:' || cellNorm === 'TIPO' || cellNorm.startsWith('TIPO:')) {
          const inlineVal = rawCell.includes(':') ? rawCell.split(':').slice(1).join(':').trim() : '';
          const v = inlineVal || nextNonEmptyRight(row, c, 8, ['ARMADURA', 'ROLAGEM']);
          if (v) type = v;
        } else if (cellNorm === 'ND:' || cellNorm === 'ND' || cellNorm.startsWith('ND:')) {
          const inlineVal = rawCell.includes(':') ? rawCell.split(':').slice(1).join(':').trim() : '';
          const v = inlineVal || nextNonEmptyRight(row, c, 8);
          if (v) nd = v;
        } else if (cellNorm.includes('PROEFICI') || cellNorm.includes('PROFICI')) {
          const inlineVal = rawCell.includes(':') ? rawCell.split(':').slice(1).join(':').trim() : '';
          const v = inlineVal || nextNonEmptyRight(row, c, 8);
          if (v) proficiency = v;
        } else if (cellNorm === 'FORCA') {
          const v = firstNonEmptyBelow(r + 1, Math.min(rEnd, r + 3), c, c + 2, (x) => /^-?\d+$/.test(x.trim()));
          if (v !== '') attrs.forca = parseNum(v, 0);
        } else if (cellNorm === 'ESPIRITO') {
          const v = firstNonEmptyBelow(r + 1, Math.min(rEnd, r + 3), c, c + 2, (x) => /^-?\d+$/.test(x.trim()));
          if (v !== '') attrs.espirito = parseNum(v, 0);
        } else if (cellNorm === 'AGILIDADE') {
          const v = firstNonEmptyBelow(r + 1, Math.min(rEnd, r + 3), c, c + 2, (x) => /^-?\d+$/.test(x.trim()));
          if (v !== '') attrs.agilidade = parseNum(v, 0);
        } else if (cellNorm === 'RESISTENCIA') {
          const v = firstNonEmptyBelow(r + 1, Math.min(rEnd, r + 3), c, c + 2, (x) => /^-?\d+$/.test(x.trim()));
          if (v !== '') attrs.resistencia = parseNum(v, 0);
        } else if (cellNorm.includes('PONTOS DE VIDA')) {
          const v = firstNonEmptyBelow(r + 1, Math.min(rEnd, r + 4), c, c + 8, (x) => /^\d+$/.test(x.trim()));
          if (v !== '') hpMax = Math.max(1, parseNum(v, 30));
        } else if (cellNorm === 'XP :' || cellNorm === 'XP:' || cellNorm === 'XP' || cellNorm.startsWith('XP:')) {
          const inlineVal = rawCell.includes(':') ? rawCell.split(':').slice(1).join(':').trim() : '';
          const v = inlineVal || nextNonEmptyRight(row, c, 9, ['CD', 'BONUS']);
          if (v) xp = /^\d+$/.test(v) ? `${v} XP` : v;
        } else if (cellNorm.startsWith('DESLOCAMENTO')) {
          const inlineVal = rawCell.includes(':') ? rawCell.split(':').slice(1).join(':').trim() : '';
          const v = inlineVal || nextNonEmptyRight(row, c, 9, ['CD', 'BONUS']);
          if (v) speed = /^\d+([.,]\d+)?$/.test(v) ? `${v}m` : v;
        } else if (cellNorm === 'CD:' || cellNorm === 'CD' || cellNorm.startsWith('CD:')) {
          const inlineVal = rawCell.includes(':') ? rawCell.split(':').slice(1).join(':').trim() : '';
          const v = inlineVal || nextNonEmptyRight(row, c, 6, ['BONUS']);
          if (v) cd = parseNum(v, 12);
        } else if (cellNorm.includes('BONUS DE ATT')) {
          const inlineVal = rawCell.includes(':') ? rawCell.split(':').slice(1).join(':').trim() : '';
          const v = inlineVal || nextNonEmptyRight(row, c, 6);
          if (v) atkBonus = parseNum(v, 0);
        } else if (cellNorm.includes('BONUS DE HAB')) {
          const inlineVal = rawCell.includes(':') ? rawCell.split(':').slice(1).join(':').trim() : '';
          const v = inlineVal || nextNonEmptyRight(row, c, 6);
          if (v) skillBonus = parseNum(v, 0);
        }
      }
    }

    // -----------------------------------------------------------------------
    // 1. EXTRAI TODOS OS ATAQUES DO CARD (EMPILHADOS VERTICALMENTE E/OU LADO A LADO)
    // -----------------------------------------------------------------------
    const attacks = [];
    const passives = [];
    const attackZones = [];

    for (let r = r0 + 1; r <= rEnd - 1; r++) {
      const row = rows[r];
      if (!row) continue;
      for (let c = 20; c < row.length; c++) {
        if (normalizeText(row[c]) !== 'ROLAGEM') continue;

        // Detecta colunas Dano, Recarga e Ação na mesma linha r
        let danoCol = -1;
        let recargaCol = -1;
        let acaoCol = -1;
        let nextRollCol = row.length;

        for (let k = c + 1; k <= Math.min(row.length - 1, c + 16); k++) {
          const h = normalizeText(row[k]);
          if (h === 'ROLAGEM') {
            nextRollCol = k;
            break;
          }
          if (h === 'DANO' && danoCol === -1) danoCol = k;
          else if (h === 'RECARGA' && recargaCol === -1) recargaCol = k;
          else if (h === 'ACAO' && acaoCol === -1) acaoCol = k;
        }

        const blockEndCol = Math.min(
          nextRollCol - 1,
          acaoCol !== -1 ? acaoCol + 4 : (danoCol !== -1 ? danoCol + 8 : c + 13)
        );

        // Nome do ataque na linha logo acima (r - 1) dentro da faixa horizontal deste bloco
        const titleRow = rows[r - 1] || [];
        let atkName = '';
        for (let k = Math.max(20, c - 1); k <= Math.min(titleRow.length - 1, blockEndCol); k++) {
          const cand = String(titleRow[k] || '').trim();
          if (cand && !isNoiseTitle(cand)) {
            atkName = cand;
            break;
          }
        }

        // Valores na linha logo abaixo (r + 1)
        const valRow = rows[r + 1] || [];
        const pickInSpan = (fromCol, toCol) => {
          if (fromCol < 0) return '';
          for (let k = fromCol; k <= Math.min(valRow.length - 1, toCol); k++) {
            const v = String(valRow[k] || '').trim();
            if (v) return v;
          }
          return '';
        };

        const rollEnd = danoCol > c ? danoCol - 1 : c + 2;
        const rollFormula = pickInSpan(c, rollEnd);

        const danoEnd = recargaCol > danoCol
          ? recargaCol - 1
          : (acaoCol > danoCol ? acaoCol - 1 : danoCol + 3);
        const damageFormula = danoCol !== -1 ? pickInSpan(danoCol, danoEnd) : '';

        const recargaEnd = acaoCol > recargaCol ? acaoCol - 1 : recargaCol + 2;
        const rawCooldown = recargaCol !== -1 ? pickInSpan(recargaCol, recargaEnd) : '';
        const cooldown = /^[-–—]+$/.test(rawCooldown) ? '' : rawCooldown;

        const action = acaoCol !== -1 ? pickInSpan(acaoCol, Math.min(blockEndCol, acaoCol + 4)) : '';

        // Descrição nas linhas abaixo de valRow (para antes de qualquer próximo ataque empilhado!)
        let desc = '';
        let descRowEnd = r + 1;
        for (let dr = r + 2; dr <= Math.min(rEnd, r + 5); dr++) {
          // Se a linha dr+1 já tem ROLAGEM nesta faixa, então dr é o TÍTULO do próximo ataque!
          const nextRow = rows[dr + 1] || [];
          let nextIsRolagem = false;
          for (let k = Math.max(20, c - 1); k <= Math.min(nextRow.length - 1, c + 3); k++) {
            if (normalizeText(nextRow[k]) === 'ROLAGEM') {
              nextIsRolagem = true;
              break;
            }
          }
          if (nextIsRolagem) break;

          const dRow = rows[dr] || [];
          let foundText = '';
          for (let k = c; k <= Math.min(dRow.length - 1, c + 4); k++) {
            const dv = String(dRow[k] || '').trim();
            if (dv && normalizeText(dv) !== 'ROLAGEM') {
              foundText = dv;
              break;
            }
          }
          if (foundText) {
            // Se já coletamos a descrição principal e surgiu um título curto que tem texto longo abaixo, é uma passiva embaixo!
            if (desc && foundText.length <= 65 && String(rows[dr + 1]?.[c] || '').trim().length > 25) {
              break;
            }
            desc = desc ? `${desc} ${foundText}` : foundText;
            descRowEnd = dr;
            break;
          }
        }

        attackZones.push({
          rStart: Math.max(r0, r - 1),
          rEnd: descRowEnd,
          cStart: c,
          cEnd: blockEndCol
        });

        if (atkName || rollFormula || damageFormula) {
          attacks.push({
            id: `batk-${idx}-${r}-${c}`,
            name: atkName || `Ataque ${attacks.length + 1}`,
            rollFormula: rollFormula || `1d20+${atkBonus}`,
            damageFormula: damageFormula || '1d6',
            cooldown,
            action: action || 'Padrão',
            desc
          });
        }
      }
    }

    // -----------------------------------------------------------------------
    // 2. EXTRAI PASSIVAS / HABILIDADES ESPECIAIS (EXCLUINDO TODAS AS ZONAS DE ATAQUE)
    // -----------------------------------------------------------------------
    const isInsideAttackZone = (r, c) =>
      attackZones.some((z) => r >= z.rStart && r <= z.rEnd && c >= z.cStart && c <= z.cEnd);

    const hasRolagemBelow = (r, c) => {
      const nr = rows[r + 1] || [];
      for (let k = Math.max(20, c - 1); k <= Math.min(nr.length - 1, c + 3); k++) {
        if (normalizeText(nr[k]) === 'ROLAGEM') return true;
      }
      return false;
    };

    // (a) Passivas no topo r0 (ex.: Colosso de Pedra à direita)
    if (rows[r0]) {
      let lastTitle = '';
      for (let c = 22; c < rows[r0].length; c++) {
        const val = String(rows[r0][c] || '').trim();
        if (!val || val === lastTitle) continue;
        lastTitle = val;
        const isSameAsAttackTitle = attacks.some((a) => normalizeText(a.name) === normalizeText(val));
        if (isSameAsAttackTitle || hasRolagemBelow(r0, c) || isNoiseTitle(val)) continue;

        let pDesc = '';
        for (let pr = r0 + 1; pr <= Math.min(rEnd, r0 + 5); pr++) {
          const pv = String(rows[pr]?.[c] || '').trim();
          if (pv && !isNoiseTitle(pv) && pv.length > 15) {
            pDesc = pv;
            break;
          }
        }
        if (pDesc) {
          passives.push({ id: `bpas-top-${idx}-${c}`, name: val, desc: pDesc });
        }
      }
    }

    // (b) Passivas posicionadas abaixo no card (ex.: Munição Viva no Missimon)
    for (let r = r0 + 2; r <= rEnd - 1; r++) {
      const row = rows[r];
      if (!row) continue;
      for (let c = 22; c < row.length; c++) {
        if (isInsideAttackZone(r, c) || hasRolagemBelow(r, c)) continue;
        const title = String(row[c] || '').trim();
        if (isNoiseTitle(title)) continue;
        if (isInsideAttackZone(r + 1, c)) continue;

        const nextRowVal = String(rows[r + 1]?.[c] || '').trim();
        if (nextRowVal && nextRowVal.length > 22 && normalizeText(nextRowVal) !== normalizeText(title)) {
          const already = passives.some((p) => normalizeText(p.name) === normalizeText(title));
          if (!already) {
            passives.push({ id: `bpas-bot-${idx}-${r}-${c}`, name: title, desc: nextRowVal });
          }
        }
      }
    }

    creatures.push({
      id: `bestiary-${normalizeText(stageLabel)}-${idx}-${normalizeText(name).slice(0, 16)}`,
      name,
      stage: stageLabel,
      defaultSize,
      element,
      type,
      nd,
      proficiency,
      armor,
      hpMax,
      xp,
      speed,
      cd,
      atkBonus,
      skillBonus,
      attrs,
      attacks,
      passives
    });
  }

  return creatures;
};

// Rola qualquer fórmula do Bestiário (ex.: "1d20+4", "2d6 + 3", "1d8+2")
const parseBestiaryRollFormula = (formulaStr) => {
  const clean = String(formulaStr || '').replace(/\s+/g, '');
  const m = clean.match(/^(\d*)d(\d+)([+-]\d+)?/i);
  if (!m) {
    const flat = parseNum(clean, 0);
    const r = rollDie(20);
    return { count: 1, sides: 20, bonus: flat, rolls: [r], total: Math.max(1, r + flat) };
  }
  const count = Math.max(1, parseInt(m[1] || '1', 10));
  const sides = Math.max(2, parseInt(m[2], 10));
  const bonus = m[3] ? parseInt(m[3], 10) : 0;
  const rolls = Array.from({ length: count }, () => rollDie(sides));
  const sum = rolls.reduce((a, b) => a + b, 0);
  return { count, sides, bonus, rolls, total: Math.max(1, sum + bonus) };
};

// ============================================================================
// CONSTANTES E FALLBACKS COMPLETOS DO LIVRO DE REGRAS
// ============================================================================
const XP_TABLE = {
  1: 0, 2: 300, 3: 900, 4: 1800, 5: 3000,
  6: 4500, 7: 6500, 8: 9000, 9: 12000, 10: 15500,
  11: 19500, 12: 24000, 13: 29000, 14: 35000, 15: 42000,
  16: 50000, 17: 59000, 18: 69000, 19: 80000, 20: 95000
};

const getProficiency = (level) => {
  const lvl = Math.max(1, Math.min(20, Number(level) || 1));
  if (lvl <= 4) return 2;
  if (lvl <= 8) return 3;
  if (lvl <= 12) return 4;
  if (lvl <= 16) return 5;
  return 6;
};

const getMaxPowers = (level) => 1 + Math.floor((Number(level) || 1) / 2);
const getExtraAttrPoints = (level) => [4, 8, 12, 16, 19].filter((m) => (Number(level) || 1) >= m).length;

const getUnlockedMilestone = (level) => {
  const lvl = Number(level) || 1;
  if (lvl >= 20) return 'Modo Explosivo / Fusão';
  if (lvl >= 15) return 'Mega';
  if (lvl >= 10) return 'Perfeito (Ultimate)';
  if (lvl >= 5) return 'Campeão (Champion)';
  return 'Novato (Rookie)';
};

const FALLBACK_ARCHETYPES = [
  { id: 'genio', name: 'O Gênio da Rede', desc: '+1 Intelecto | Prof: Computação/Hackear. Vantagem em portas digitais, terminais da cidade e interceptar sinais.' },
  { id: 'atleta', name: 'O Atleta', desc: '+1 Coragem | Prof: Atletismo. +3m deslocamento base (12m); Vantagem contra exaustão física.' },
  { id: 'rebelde', name: 'O Rebelde', desc: '+1 Coragem ou Coração | Prof: Furtividade. Lábia natural nas ruas para extrair rumores sem levantar suspeitas.' },
  { id: 'invisivel', name: 'O Invisível', desc: '+1 Intelecto ou Coração | Prof: Furtividade. Vantagem para se esconder/despistar usando distrações urbanas.' },
  { id: 'lider', name: 'O Líder Nato', desc: '+1 Coração ou Coragem | Prof: Diplomacia. 1x/combate, Ação Livre: transfere 1 PVin seu para o Digivice de um aliado.' },
  { id: 'herdeiro', name: 'O Herdeiro Corporativo', desc: '+1 Intelecto ou Coração | Prof: Diplomacia ou Enganação. Dobro do dinheiro inicial (2.000 B$) e Acesso VIP.' },
  { id: 'escolhido', name: 'O Escolhido Precoce', desc: '+1 Intelecto ou Coração | Prof: Instinto Ancestral. 1x/combate, Ação Livre: concede Vantagem no próximo ataque ou resistência do Digimon.' },
  { id: 'prodigio', name: 'O Prodígio Arruinado', desc: '+1 Intelecto ou Coragem | Prof: Vontade. Quando aliado cai a 0 PV ou sofre crítico: recupera 2 PVin e dá Vantagem ao parceiro.' },
  { id: 'veterano', name: 'O Veterano Assombrado', desc: '+1 Coração ou Coragem | Prof: Sobrevivência. Se você ou Digimon < 50% PV: +3 Armadura e imune a Amedrontado até o fim do combate.' },
  { id: 'pesquisador', name: 'O Pesquisador Proibido', desc: '+1 Intelecto ou Coração | Prof: Conhecimento. Ação de Movimento + 1 PVin: lê aura descobrindo Elemento, Tipo e vulnerabilidade.' },
  { id: 'endividado', name: 'O Combatente Endividado', desc: '+1 Coragem | Prof: Atletismo. 1x/cena: rerrola um teste crítico falho seu ou do parceiro.' },
  { id: 'brigao', name: 'O Brigão', desc: '+1 Coragem | Prof: Atletismo. Ataques desarmados atingem Digimons (1d6+Coragem); Soco de Vínculo (2 PVin): +2d6 dano.' },
  { id: 'cartas', name: 'O Domador de Cartas', desc: '+1 Intelecto | Prof: Computação/Hackear. 1x/combate ao ativar Plug-in: +1 rodada de duração OU +1 no bônus.' },
  { id: 'pacificador', name: 'O Pacificador', desc: '+1 Coração | Prof: Diplomacia. 1º teste social com Vantagem; evitar combate por diálogo recupera 1 PVin de todos aliados.' },
  { id: 'impulsivo', name: 'O Impulsivo', desc: '+1 Coragem | Prof: Vontade. 1x/cena quando Digimon < 50% PV: +1 em Ataque e Resistência até o fim do combate.' },
  { id: 'estrategista', name: 'O Estrategista', desc: '+1 Intelecto | Prof: Investigação/Percepção. 1x/combate, Ação Livre: próximo ataque do Digimon contra inimigo escolhido tem Vantagem.' },
  { id: 'mecanico', name: 'O Mecânico', desc: '+1 Intelecto | Prof: Mecânica/Ofício. Descanso Curto repara equipamento ou restaura Plug-in; Vantagem com eletrônicos.' },
  { id: 'cuidador', name: 'O Cuidador', desc: '+1 Coração | Prof: Medicina. Ao usar Medicina ou Consumível para curar aliado, soma Coração à cura.' },
  { id: 'contadora', name: 'A Contadora de Histórias', desc: '+1 Coração ou Intelecto | Prof: Conhecimento/Diplomacia. 1x/cena ao falhar em situação já enfrentada, ganha Vantagem nos próximos testes.' }
];

const FALLBACK_POWERS = [
  { id: 'ataque_sincronizado', name: 'Ataque Sincronizado', cost: 1, action: 'Livre', desc: 'Concede Vantagem no próximo teste de ataque do seu Digimon parceiro neste turno.' },
  { id: 'foco_batalha', name: 'Foco de Batalha', cost: 2, action: 'Padrão', desc: 'Seu Digimon recebe +2 em testes de ataque e +1 dado de dano até o início do seu próximo turno.' },
  { id: 'postura_defensiva', name: 'Postura Defensiva', cost: 1, action: 'Reação', desc: 'Quando seu Digimon for alvo de um ataque, concede +3 na Defesa contra aquele ataque.' },
  { id: 'cura_digital', name: 'Cura Digital', cost: 2, action: 'Padrão', desc: 'Canaliza energia do Digivice para curar 2d6 + Coração de PV do seu Digimon parceiro.' },
  { id: 'despertar', name: 'Despertar!', cost: 1, action: 'Reação', desc: 'Remove imediatamente uma condição mental ou de controle (Atordoado, Adormecido, Confuso, Assustado) do parceiro.' },
  { id: 'escudo_humano', name: 'Escudo Humano', cost: 0, action: 'Reação', desc: 'Você se coloca na frente de um ataque direcionado ao seu Digimon, sofrendo o dano no lugar dele.' },
  { id: 'analise_fraqueza', name: 'Análise de Fraqueza', cost: 1, action: 'Movimento', desc: 'Revela Tipo, Elemento e concede +2 no próximo ataque contra o alvo analisado.' },
  { id: 'sobrecarga_dados', name: 'Sobrecarga de Dados', cost: 2, action: 'Livre', desc: 'Adiciona +2 dados de dano ao próximo ataque especial do seu Digimon neste turno.' },
  { id: 'surto_vinculo', name: 'Surto de Vínculo', cost: 3, action: 'Livre', desc: 'Seu Digimon ganha uma Ação Padrão adicional neste turno.' },
  { id: 'digievolucao_interceptora', name: 'Digievolução Interceptora', cost: 1, action: 'Reação', desc: 'Permite Digievoluir como Reação ao ataque de um inimigo (além do custo normal da evolução).' }
];

const FALLBACK_CONDITIONS = [
  { id: 'queimado', name: 'Queimado', desc: 'Sofre 1d4 de dano de fogo no início de cada turno; teste de Fortitude para apagar.' },
  { id: 'envenenado', name: 'Envenenado', desc: 'Desvantagem em testes de ataque e habilidade; pode sofrer dano contínuo.' },
  { id: 'corrompido', name: 'Corrompido', desc: 'Dados instáveis: sofre dano extra de Luz/Vacina e penalidade em Vontade.' },
  { id: 'sangrando', name: 'Sangrando', desc: 'Perde 1d4 PV no início de cada turno até receber cura ou sucesso em Medicina.' },
  { id: 'lento', name: 'Lento', desc: 'Deslocamento reduzido à metade e -2 em Reflexos e Defesa.' },
  { id: 'agarrado', name: 'Agarrado', desc: 'Deslocamento 0; exige teste resistido de Atletismo/Luta para escapar.' },
  { id: 'enraizado', name: 'Enraizado/Imobilizado', desc: 'Deslocamento 0; ataques contra o alvo têm Vantagem.' },
  { id: 'caido', name: 'Caído', desc: 'Desvantagem em ataques corpo a corpo; inimigos adjacentes têm Vantagem.' },
  { id: 'cego', name: 'Cego', desc: 'Falha automática em testes de visão; Desvantagem em ataques.' },
  { id: 'surdo', name: 'Surdo', desc: 'Falha automática em testes auditivos; não pode receber comandos verbais.' },
  { id: 'assustado', name: 'Assustado', desc: 'Desvantagem em testes enquanto a fonte do medo estiver visível.' },
  { id: 'enfeiticado', name: 'Enfeitiçado', desc: 'Não pode atacar o encantador; encantador tem Vantagem social.' },
  { id: 'bugado', name: 'Bugado/Confuso', desc: 'Ações erráticas; role 1d6 no início do turno para agir.' },
  { id: 'vulneravel', name: 'Vulnerável', desc: 'Sofre +1 dado de dano adicional em todos os ataques recebidos.' },
  { id: 'atordoado', name: 'Atordoado', desc: 'Incapacitado; falha automática em Reflexos e Força.' },
  { id: 'adormecido', name: 'Adormecido', desc: 'Incapacitado e Caído; ataques corpo a corpo são Críticos automáticos.' },
  { id: 'paralisado', name: 'Congelado/Paralisado', desc: 'Incapacitado, não se move nem fala; ataques adjacentes são Críticos.' }
];

const FALLBACK_PASSIVES = [
  { id: 'voo', name: 'Voo Digital', desc: 'Deslocamento de voo igual ao terrestre; ignora terreno difícil no solo.' },
  { id: 'armadura_chrome', name: 'Armadura Chrome Digizoid', desc: 'Recebe +2 na Armadura e Redução de Dano 2 contra ataques físicos.' },
  { id: 'regeneracao', name: 'Regeneração de Dados', desc: 'Recupera 1d6 PV no início de cada turno enquanto estiver consciente.' },
  { id: 'visao_noturna', name: 'Visão de Dados', desc: 'Enxerga perfeitamente na escuridão e detecta Digimons invisíveis a até 9m.' }
];

const FALLBACK_ITEMS = [
  { id: 'carne', name: 'Pedaço de Carne', space: 1, price: 50, category: 'Consumível', desc: 'Recupera 2d6 PV do Digimon parceiro.' },
  { id: 'disco_p', name: 'Disco de Recuperação P', space: 1, price: 120, category: 'Consumível', desc: 'Restaura 2d6 + 4 PV instantaneamente.' },
  { id: 'plug_vel', name: 'Plug-in de Velocidade', space: 1, price: 200, category: 'Plug-in', desc: '+2 Agilidade e +3m deslocamento por 3 rodadas.' },
  { id: 'plug_for', name: 'Plug-in de Força', space: 1, price: 200, category: 'Plug-in', desc: '+2 Força e +1d6 em ataques físicos por 3 rodadas.' }
];

const FALLBACK_DIGIMONS = [
  {
    id: 'fb-agumon', name: 'Agumon', photo: '', element: 'Fogo', type: 'Vacina',
    attacks: [
      { id: 'a1', name: 'Garra Rápida', dice: '1d6', attr: 'forca', pvin: 0, element: 'Neutro', action: 'Padrão', desc: 'Ataque físico básico.' },
      { id: 'a2', name: 'Chama Neném', dice: '2d6', attr: 'espirito', pvin: 2, element: 'Fogo', action: 'Padrão', desc: 'Dispara bola de fogo.' }
    ]
  },
  {
    id: 'fb-gabumon', name: 'Gabumon', photo: '', element: 'Gelo', type: 'Data',
    attacks: [
      { id: 'a1', name: 'Chifre Pequeno', dice: '1d6', attr: 'forca', pvin: 0, element: 'Neutro', action: 'Padrão', desc: 'Investida física.' },
      { id: 'a2', name: 'Fogo Azul', dice: '2d6', attr: 'espirito', pvin: 2, element: 'Gelo', action: 'Padrão', desc: 'Chama azul congelante.' }
    ]
  },
  {
    id: 'fb-greymon', name: 'Greymon', photo: '', element: 'Fogo', type: 'Vacina',
    attacks: [
      { id: 'a1', name: 'Chifrada Poderosa', dice: '2d6', attr: 'forca', pvin: 0, element: 'Neutro', action: 'Padrão', desc: 'Investida com chifres.' },
      { id: 'a2', name: 'Mega Chama', dice: '3d8', attr: 'espirito', pvin: 4, element: 'Fogo', action: 'Padrão', desc: 'Grande explosão flamejante.' }
    ]
  },
  {
    id: 'fb-wargreymon', name: 'WarGreymon', photo: '', element: 'Fogo', type: 'Vacina',
    attacks: [
      { id: 'a1', name: 'Dramon Killer', dice: '4d8', attr: 'forca', pvin: 0, element: 'Metal', action: 'Padrão', desc: 'Corte com manoplas.' },
      { id: 'a2', name: 'Grande Tornado', dice: '5d12', attr: 'agilidade', pvin: 8, element: 'Vento', action: 'Padrão', desc: 'Gira perfurando o alvo.' },
      { id: 'a3', name: 'Força Terra', dice: '8d12', attr: 'espirito', pvin: 14, element: 'Fogo', action: 'Padrão', desc: 'Esfera solar gigantesca.' }
    ]
  }
];

const FALLBACK_ARMOR = [
  {
    id: 'fb-flamedramon', name: 'Flamedramon', photo: '', digimental: 'Coragem', element: 'Fogo', type: 'Livre',
    pvt: 40, bonus: { forca: 2, espirito: 0, agilidade: 0, resistencia: 1 },
    passiveName: 'Chama Indomável', passiveDesc: '+1d6 de dano de fogo em ataques corpo a corpo.',
    attacks: [
      { id: 'ar1', name: 'Punho de Fogo', dice: '2d6', attr: 'forca', pvin: 0, element: 'Fogo', action: 'Padrão', desc: 'Soco flamejante.' },
      { id: 'ar2', name: 'Foguete de Fogo', dice: '3d8', attr: 'espirito', pvin: 4, element: 'Fogo', action: 'Padrão', desc: 'Envolve o corpo em chamas e investe.' }
    ]
  }
];

const FALLBACK_JOGRESS = [
  {
    id: 'fb-omegamon', name: 'Omegamon', photo: '', fusion: 'WarGreymon + MetalGarurumon', element: 'Fogo / Gelo', type: 'Vacina',
    hpMax: 300, attrs: { forca: 9, espirito: 9, agilidade: 8, resistencia: 8 }, speed: 12,
    passiveName: 'Escudo da Coragem', passiveDesc: 'Imune a condições de medo e +2 em testes de resistência.',
    attacks: [
      { id: 'jg1', name: 'Espada Transcendente', dice: '6d10', attr: 'forca', pvin: 0, element: 'Metal', action: 'Padrão', desc: 'Golpe de espada lendária.' },
      { id: 'jg2', name: 'Canhão Supremo', dice: '8d12', attr: 'espirito', pvin: 10, element: 'Gelo', action: 'Padrão', desc: 'Disparo de zero absoluto.' }
    ]
  }
];

const FALLBACK_BURST = [
  {
    id: 'fb-shineburst', name: 'ShineGreymon Burst Mode', photo: '', baseForm: 'ShineGreymon', element: 'Fogo', type: 'Vacina',
    pvt: 100, bonus: { forca: 9, espirito: 9, agilidade: 9, resistencia: 9 }, speed: 12,
    passiveName: 'Aura Solar Suprema', passiveDesc: 'Inimigos adjacentes sofrem 2d6 de dano de fogo no início do turno.',
    attacks: [
      { id: 'br1', name: 'Espada Corona', dice: '6d10', attr: 'forca', pvin: 0, element: 'Fogo', action: 'Padrão', desc: 'Espada de plasma solar.' },
      { id: 'br2', name: 'Final Shining Burst', dice: '10d12', attr: 'espirito', pvin: 16, element: 'Fogo', action: 'Padrão', desc: 'Explosão supernova total.' }
    ]
  }
];

const TAMER_SKILLS = [
  { id: 'atletismo', name: 'Atletismo', attr: 'coragem' },
  { id: 'fortitude', name: 'Fortitude', attr: 'coragem' },
  { id: 'furtividade', name: 'Furtividade', attr: 'coragem' },
  { id: 'ladinagem', name: 'Ladinagem', attr: 'coragem' },
  { id: 'reflexos', name: 'Reflexos', attr: 'coragem' },
  { id: 'computacao', name: 'Computação/Hackear', attr: 'intelecto' },
  { id: 'conhecimento', name: 'Conhecimento', attr: 'intelecto' },
  { id: 'investigacao', name: 'Investigação', attr: 'intelecto' },
  { id: 'mecanica', name: 'Mecânica / Ofício', attr: 'intelecto' },
  { id: 'medicina', name: 'Medicina', attr: 'intelecto' },
  { id: 'percepcao', name: 'Percepção', attr: 'intelecto' },
  { id: 'sobrevivencia', name: 'Sobrevivência', attr: 'intelecto' },
  { id: 'diplomacia', name: 'Diplomacia', attr: 'coracao' },
  { id: 'enganacao', name: 'Enganação', attr: 'coracao' },
  { id: 'intuicao', name: 'Intuição', attr: 'coracao' },
  { id: 'trato', name: 'Trato com Monstros', attr: 'coracao' },
  { id: 'vontade', name: 'Vontade', attr: 'coracao' }
];

const DIGIMON_SKILLS = [
  { id: 'atletismo', name: 'Atletismo', attr: 'forca' },
  { id: 'brutalidade', name: 'Brutalidade', attr: 'forca' },
  { id: 'luta', name: 'Luta / Agarrar', attr: 'forca' },
  { id: 'instinto', name: 'Instinto Ancestral', attr: 'espirito' },
  { id: 'intimidacao', name: 'Intimidação', attr: 'espirito' },
  { id: 'percepcao', name: 'Percepção', attr: 'espirito' },
  { id: 'vontade', name: 'Vontade', attr: 'espirito' },
  { id: 'acrobacia', name: 'Acrobacia', attr: 'agilidade' },
  { id: 'furtividade', name: 'Furtividade', attr: 'agilidade' },
  { id: 'iniciativa', name: 'Iniciativa', attr: 'agilidade' },
  { id: 'reflexos', name: 'Reflexos', attr: 'agilidade' },
  { id: 'fortitude', name: 'Fortitude', attr: 'resistencia' },
  { id: 'guarda', name: 'Guarda / Bloqueio', attr: 'resistencia' },
  { id: 'sobrevivencia', name: 'Sobrevivência', attr: 'resistencia' }
];

const DIGIMON_TYPES = ['Vacina', 'Vírus', 'Data', 'Livre'];
const DIGIMON_ELEMENTS = [
  'Fogo', 'Água', 'Madeira', 'Terra', 'Trovão', 'Vento', 'Gelo', 'Metal', 'Luz', 'Trevas', 'Neutro'
];

const formatMod = (n) => {
  const v = Number(n) || 0;
  return v >= 0 ? `+${v}` : `${v}`;
};

const addOrStackInventoryItem = (items, incoming) => {
  const list = Array.isArray(items) ? items : [];
  const targetName = normalizeText(incoming?.name);
  const addQty = Math.max(1, Math.floor(Number(incoming?.qty) || 1));
  if (!targetName) return list;

  let mergedItem = null;
  const result = [];
  for (const it of list) {
    if (normalizeText(it?.name) === targetName) {
      if (!mergedItem) {
        mergedItem = {
          ...it,
          qty: Math.max(1, Number(it.qty) || 1) + addQty,
          space: it.space !== undefined ? Number(it.space) : (Number(incoming.space) || 0),
          category: it.category || incoming.category || 'Consumível',
          desc: it.desc || incoming.desc || ''
        };
        result.push(mergedItem);
      } else {
        mergedItem.qty += Math.max(1, Number(it.qty) || 1);
      }
    } else {
      result.push(it);
    }
  }

  if (!mergedItem) {
    result.push({
      id: `it-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      name: String(incoming.name || '').trim(),
      qty: addQty,
      space: Math.max(0, Number(incoming.space) || 0),
      category: incoming.category || 'Consumível',
      desc: incoming.desc || ''
    });
  }
  return result;
};

const mergeDuplicateInventoryItems = (items) => {
  const list = Array.isArray(items) ? items : [];
  const byName = new Map();
  const result = [];
  for (const it of list) {
    const key = normalizeText(it?.name);
    if (!key) {
      result.push(it);
      continue;
    }
    const existing = byName.get(key);
    if (existing) {
      existing.qty = (Number(existing.qty) || 1) + (Number(it.qty) || 1);
      if (!existing.desc && it.desc) existing.desc = it.desc;
    } else {
      const copy = { ...it, qty: Math.max(1, Number(it.qty) || 1) };
      byName.set(key, copy);
      result.push(copy);
    }
  }
  return result;
};

const matchCanonicalElement = (raw) => {
  const n = normalizeText(raw);
  if (!n) return '';
  if (n.includes('PLANTA') || n.includes('NATUREZA') || n.includes('MADEIRA')) return 'Madeira';
  if (n.includes('SANTO') || n.includes('SAGRADO') || n.includes('OURO') || n.includes('LUZ')) return 'Luz';
  if (n.includes('RAIO') || n.includes('ELETR') || n.includes('TROVAO')) return 'Trovão';
  if (n.includes('AGUA')) return 'Água';
  if (n.includes('TREVA') || n.includes('ESCURID')) return 'Trevas';
  const exact = DIGIMON_ELEMENTS.find((el) => normalizeText(el) === n);
  return exact || '';
};

const splitDualElements = (rawElement, rawElement2 = '') => {
  const parts = String(rawElement || '')
    .split(/\s*(?:\/|\||,|;|e)\s*/i)
    .map((p) => matchCanonicalElement(p))
    .filter(Boolean);
  const e1 = parts[0] || 'Neutro';
  const fromSecond = matchCanonicalElement(rawElement2);
  const candidate2 = fromSecond || parts[1] || '';
  const e2 = candidate2 && candidate2 !== e1 ? candidate2 : '';
  return { element: e1, element2: e2 };
};

const TYPE_CHART = {
  Vacina: { strong: ['Vírus'], weak: ['Data'], neutral: ['Vacina', 'Livre'] },
  Vírus: { strong: ['Data'], weak: ['Vacina'], neutral: ['Vírus', 'Livre'] },
  Data: { strong: ['Vacina'], weak: ['Vírus'], neutral: ['Data', 'Livre'] },
  Livre: { strong: [], weak: [], neutral: ['Vacina', 'Vírus', 'Data', 'Livre'] }
};

const ELEMENT_DISPLAY_NAMES = {
  Fogo: 'Fogo',
  Água: 'Água',
  Madeira: 'Madeira (Planta)',
  Terra: 'Terra',
  Trovão: 'Trovão (Elétrico)',
  Vento: 'Vento',
  Gelo: 'Gelo',
  Metal: 'Metal',
  Luz: 'Luz',
  Trevas: 'Trevas',
  Neutro: 'Neutro (Físico)'
};

const COMBAT_ELEMENTS = ['Fogo', 'Água', 'Madeira', 'Terra', 'Trovão', 'Vento', 'Gelo', 'Metal', 'Luz', 'Trevas'];

const ELEMENT_CHART = {
  Fogo: { strong: ['Madeira', 'Gelo'], weak: ['Água', 'Terra'] },
  Água: { strong: ['Fogo', 'Metal'], weak: ['Trovão', 'Madeira'] },
  Madeira: { strong: ['Água', 'Terra'], weak: ['Fogo', 'Metal'] },
  Terra: { strong: ['Trovão', 'Fogo'], weak: ['Vento', 'Madeira'] },
  Trovão: { strong: ['Água', 'Metal'], weak: ['Terra', 'Madeira'] },
  Vento: { strong: ['Terra', 'Madeira'], weak: ['Trovão', 'Gelo'] },
  Gelo: { strong: ['Água', 'Vento'], weak: ['Fogo', 'Metal'] },
  Metal: { strong: ['Madeira', 'Gelo'], weak: ['Água', 'Trovão'] },
  Luz: { strong: ['Trevas'], weak: ['Luz'] },
  Trevas: { strong: ['Luz'], weak: ['Trevas'] },
  Neutro: { strong: [], weak: [] }
};

const DAMAGE_ADV_OPTIONS = [
  { mod: 2, label: 'Vantagem Dupla', short: '+2 dados', desc: 'Vantagem no Tipo E no Elemento', tone: 'emerald' },
  { mod: 1, label: 'Vantagem Normal', short: '+1 dado', desc: 'Vantagem em Tipo ou Elemento', tone: 'cyan' },
  { mod: 0, label: 'Neutro', short: '0 dados', desc: 'Sem vantagem ou vantagem e desvantagem se anulam', tone: 'slate' },
  { mod: -1, label: 'Desvantagem Normal', short: '-1 dado', desc: 'Desvantagem em Tipo ou Elemento', tone: 'amber' },
  { mod: -2, label: 'Desvantagem Dupla', short: '-2 dados', desc: 'Desvantagem no Tipo E no Elemento', tone: 'rose' }
];

const calculateAdvantage = (atkType, atkElem, defType, defElem, defElem2 = '') => {
  let typeMod = 0;
  if (atkType && defType && atkType !== 'Livre' && defType !== 'Livre') {
    if (
      (atkType === 'Vacina' && defType === 'Vírus') ||
      (atkType === 'Vírus' && defType === 'Data') ||
      (atkType === 'Data' && defType === 'Vacina')
    ) typeMod = 1;
    else if (
      (defType === 'Vacina' && atkType === 'Vírus') ||
      (defType === 'Vírus' && atkType === 'Data') ||
      (defType === 'Data' && atkType === 'Vacina')
    ) typeMod = -1;
  }
  let elemMod = 0;
  const canonicalAtk = matchCanonicalElement(atkElem) || atkElem;
  const chart = ELEMENT_CHART[canonicalAtk];
  if (chart && canonicalAtk !== 'Neutro') {
    const defList = [matchCanonicalElement(defElem) || defElem, matchCanonicalElement(defElem2) || defElem2]
      .filter((el, idx, arr) => el && arr.indexOf(el) === idx);
    defList.forEach((defEl) => {
      if (chart.strong.includes(defEl)) elemMod += 1;
      else if (chart.weak.includes(defEl)) elemMod -= 1;
    });
    elemMod = Math.max(-1, Math.min(1, elemMod));
  }
  const total = Math.max(-2, Math.min(2, typeMod + elemMod));
  return { typeMod, elemMod, total };
};

const NORMAL_STAGES = [
  { id: 'bebe2', short: 'Bebê II', cost: 0, reqLevel: 1, attrMod: -2, hpBonus: 0, healOnEvo: 0, speed: 6 },
  { id: 'novato', short: 'Novato', cost: 0, reqLevel: 1, attrMod: 0, hpBonus: 0, healOnEvo: 0, speed: 9 },
  { id: 'campeao', short: 'Campeão', cost: 2, reqLevel: 5, attrMod: 2, hpBonus: 20, healOnEvo: 20, speed: 9 },
  { id: 'perfeito', short: 'Perfeito', cost: 4, reqLevel: 10, attrMod: 4, hpBonus: 40, healOnEvo: 40, speed: 9 },
  { id: 'mega', short: 'Mega', cost: 6, reqLevel: 15, attrMod: 6, hpBonus: 60, healOnEvo: 60, speed: 9 }
];

// Motor oficial de cálculo do Domador (Especificação Digimon RPG S v1.1)
const computeTamerCalc = (tamer) => {
  const t = tamer || {};
  const lvl = Math.max(1, Math.min(20, Number(t.level) || 1));
  const cor = Number(t.attrs?.coragem) || 0;
  const int = Number(t.attrs?.intelecto) || 0;
  const cora = Number(t.attrs?.coracao) || 0;
  const b = t.bonuses || { def: 0, speed: 0 };
  const isAtleta = normalizeText(t.archetype).includes('ATLETA');

  const hpMax = 10 + cor * 3 + (lvl - 1) * 3;
  const pvinMax = 20 + cora + Math.floor(lvl / 2);
  const def = 10 + cor + (Number(b.def) || 0);
  const speed = (isAtleta ? 12 : 9) + (Number(b.speed) || 0);
  const curLvlXp = XP_TABLE[lvl] || 0;
  const nextLvlXp = lvl < 20 ? XP_TABLE[lvl + 1] : XP_TABLE[20];
  const xpProgress = lvl >= 20 ? 100 : Math.max(0, Math.min(100, (((Number(t.xp) || 0) - curLvlXp) / Math.max(1, nextLvlXp - curLvlXp)) * 100));

  return {
    lvl,
    prof: getProficiency(lvl),
    hpMax,
    pvinMax,
    def,
    speed,
    nextLvlXp,
    xpProgress,
    maxSkills: 3 + int,
    maxPowers: getMaxPowers(lvl),
    totalAttrPoints: cor + int + cora,
    expectedAttrPoints: 6 + getExtraAttrPoints(lvl),
    remainingAttrPoints: (6 + getExtraAttrPoints(lvl)) - (cor + int + cora)
  };
};

// Motor oficial de cálculo do Digimon (Bebê II, Rookie, Champion, Ultimate, Mega, Armor, Jogress, Burst)
const computeDigimonCalc = (digimon, tamer, modeOverride = null, stageOverride = null) => {
  const d = digimon || {};
  const t = tamer || {};
  const lvl = Math.max(1, Math.min(20, Number(t.level) || 1));
  const prof = getProficiency(lvl);
  const cora = Number(t.attrs?.coracao) || 0;
  const int = Number(t.attrs?.intelecto) || 0;
  const base = d.attrs || { forca: 0, espirito: 0, agilidade: 0, resistencia: 0 };
  const baseFor = Number(base.forca) || 0;
  const baseEsp = Number(base.espirito) || 0;
  const baseAgi = Number(base.agilidade) || 0;
  const baseRes = Number(base.resistencia) || 0;

  // Fórmulas oficiais de PV base (Especificação v1.1)
  const hpRookie = 20 + baseRes * 5 + cora * 5 + (lvl - 1) * 5;
  const hpBebe2 = Math.max(1, 5 + ((baseRes - 2) * 2) + (cora * 2));

  const mode = modeOverride || d.mode || 'normal';
  const stage = stageOverride || d.stage || 'novato';

  let eff = { forca: baseFor, espirito: baseEsp, agilidade: baseAgi, resistencia: baseRes };
  let hpMax = hpRookie;
  let speed = 9;
  let activeForm = d.forms?.[stage] || d.forms?.novato || { name: 'Digimon', type: 'Vacina', element: 'Neutro', element2: '', attacks: [] };

  if (mode === 'jogress') {
    const ja = d.jogress?.attrs || {};
    eff = {
      forca: Number(ja.forca) || 0,
      espirito: Number(ja.espirito) || 0,
      agilidade: Number(ja.agilidade) || 0,
      resistencia: Number(ja.resistencia) || 0
    };
    hpMax = Math.max(1, Number(d.jogress?.hpMax) || 200);
    speed = Number(d.jogress?.speed) || 12;
    activeForm = d.jogress || activeForm;
  } else if (mode === 'armor') {
    const ab = d.armor?.bonus || {};
    eff = {
      forca: baseFor + (Number(ab.forca) || 0),
      espirito: baseEsp + (Number(ab.espirito) || 0),
      agilidade: baseAgi + (Number(ab.agilidade) || 0),
      resistencia: baseRes + (Number(ab.resistencia) || 0)
    };
    // REGRA CRÍTICA: PV real do Armor = pv_rookie (não multiplica bônus de Res do Digimental!)
    hpMax = hpRookie;
    speed = normalizeText(d.armor?.digimental).includes('AMIZADE') ? 13.5 : 9;
    activeForm = d.armor || activeForm;
  } else if (mode === 'burst') {
    const bb = d.burst?.bonus || {};
    const resolveBurstMod = (rawVal) => {
      const n = Number(rawVal);
      if (!Number.isFinite(n) || n <= 0) return 9;
      return n <= 5 ? 6 + n : n; // Aceita tanto +3 sobre Mega quanto +9 sobre Rookie
    };
    eff = {
      forca: baseFor + resolveBurstMod(bb.forca),
      espirito: baseEsp + resolveBurstMod(bb.espirito),
      agilidade: baseAgi + resolveBurstMod(bb.agilidade),
      resistencia: baseRes + resolveBurstMod(bb.resistencia)
    };
    // REGRA CRÍTICA: PV real do Burst = pv_mega = pv_rookie + 60 (+100 PVT na barra de PVT)
    hpMax = hpRookie + 60;
    speed = Number(d.burst?.speed) || 12;
    activeForm = d.burst || activeForm;
  } else {
    const stageObj = NORMAL_STAGES.find((s) => s.id === stage) || NORMAL_STAGES[1];
    const mod = stageObj.attrMod;
    eff = {
      forca: baseFor + mod,
      espirito: baseEsp + mod,
      agilidade: baseAgi + mod,
      resistencia: baseRes + mod
    };
    // Bebê II: Math.max(1, 5 + ((res_rookie - 2) * 2) + (coracao * 2)) | Champion/Ultimate/Mega: pv_rookie + 20/40/60 (SEM recalcular res_fase * 5)
    hpMax = stage === 'bebe2' ? hpBebe2 : (hpRookie + stageObj.hpBonus);
    speed = stageObj.speed;
  }

  const def = 10 + eff.agilidade;
  // CD padrão oficial da ficha: 8 + espirito_fase + proficiencia
  const cd = 8 + eff.espirito + prof;

  return {
    eff,
    hpBebe2,
    hpRookie,
    hpMax,
    def,
    cd,
    speed,
    activeForm,
    atkBonus: eff.forca + prof,
    agiBonus: eff.agilidade + prof,
    skillBonus: eff.espirito + prof,
    maxSkills: 2 + int,
    totalAttrPoints: baseFor + baseEsp + baseAgi + baseRes,
    expectedAttrPoints: 8 + getExtraAttrPoints(lvl),
    remainingAttrPoints: (8 + getExtraAttrPoints(lvl)) - (baseFor + baseEsp + baseAgi + baseRes)
  };
};

// ============================================================================
// COMPRESSÃO DE IMAGEM (RETRATO DO DOMADOR / DIGIMON) & DIGI-API
// ============================================================================
const compressImageFile = (file, maxDim = 250) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });

const digiApiImageCache = {};

// Compressão garantida < 450KB para sincronizar instantaneamente no Firestore sem estourar o limite de 1MB
const compressMapImageFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const renderAt = (dim, q) => {
          const scale = Math.min(1, dim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL('image/jpeg', q);
        };
        const presets = [
          [1400, 0.78],
          [1200, 0.70],
          [1000, 0.62],
          [850, 0.54],
          [700, 0.46],
          [560, 0.40]
        ];
        let dataUrl = '';
        for (const [dim, q] of presets) {
          dataUrl = renderAt(dim, q);
          if (dataUrl.length <= 450000) break;
        }
        resolve({ dataUrl, width: img.width, height: img.height });
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });

// Compressão leve (< 240KB) para banners de mesa sincronizarem rápido no Firestore
const compressBannerImageFile = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const renderAt = (maxW, q) => {
          const scale = Math.min(1, maxW / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          return canvas.toDataURL('image/jpeg', q);
        };
        const presets = [
          [1200, 0.78],
          [960, 0.72],
          [800, 0.64],
          [640, 0.56],
          [520, 0.48]
        ];
        let dataUrl = '';
        for (const [dim, q] of presets) {
          dataUrl = renderAt(dim, q);
          if (dataUrl.length <= 240000) break;
        }
        resolve(dataUrl);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });

const DEFAULT_SCENE_ID = 'scene-default';

const createDefaultScene = (overrides = {}) => ({
  id: DEFAULT_SCENE_ID,
  name: 'Cena Principal',
  mapImage: '',
  mapAspect: 0,
  showGrid: true,
  cols: 20,
  rows: 14,
  gridSize: 60,
  gridOffsetX: 0,
  gridOffsetY: 0,
  gridColor: '#22d3ee',
  gridOpacity: 0.32,
  cellMeters: 1.5,
  fogEnabled: false,
  fogPersist: true,
  visionRadius: 4,
  revealedCells: [],
  createdAt: 0,
  updatedAt: 0,
  ...overrides
});

const DEFAULT_BOARD_CONFIG = {
  ...createDefaultScene(),
  playersCanMove: true
};

const computeSheetTokenStats = (sh, kind = 'tamer', digimonIdx = 0) => {
  const t = sh?.tamer || {};
  const tc = computeTamerCalc(t);
  const pvinCur = Number(t.pvinCurrent ?? tc.pvinMax);

  if (kind === 'tamer') {
    return {
      name: t.name || 'Domador',
      photo: t.photo || '',
      hp: Number(t.hpCurrent ?? tc.hpMax),
      hpMax: tc.hpMax,
      hpTemp: Number(t.hpTemp || 0),
      pvin: pvinCur,
      pvinMax: tc.pvinMax,
      showPvin: true,
      color: '#22d3ee'
    };
  }

  const d = sh?.digimons?.[digimonIdx] || sh?.digimons?.[0];
  if (!d) {
    return {
      name: 'Digimon',
      photo: '',
      hp: 30,
      hpMax: 30,
      hpTemp: 0,
      pvin: pvinCur,
      pvinMax: tc.pvinMax,
      showPvin: true,
      color: '#fb923c'
    };
  }

  const dc = computeDigimonCalc(d, t);
  return {
    name: dc.activeForm.name || 'Digimon',
    photo: dc.activeForm.photo || '',
    hp: Number(d.hpCurrent ?? dc.hpMax),
    hpMax: dc.hpMax,
    hpTemp: Number(d.hpTemp || 0),
    pvin: pvinCur,
    pvinMax: tc.pvinMax,
    showPvin: true,
    color: '#fb923c'
  };
};

// ============================================================================
// GERADORES DE FICHAS
// ============================================================================
const createDigimonTemplate = (isExample = false, index = 1) => ({
  mode: 'normal', // 'normal' | 'armor' | 'jogress' | 'burst'
  stage: 'novato',
  attrs: isExample && index === 1
    ? { forca: 3, espirito: 2, agilidade: 1, resistencia: 2 }
    : { forca: 2, espirito: 2, agilidade: 2, resistencia: 2 },
  hpCurrent: isExample && index === 1 ? 60 : 40,
  hpTemp: 0,
  trainedSkills: isExample && index === 1 ? ['brutalidade', 'luta', 'fortitude'] : [],
  conditions: [],
  passives: isExample && index === 1
    ? [{ id: 'p1', name: 'Coração Valente', desc: '+1 em testes contra Amedrontado e +1d4 de dano abaixo de 50% PV.' }]
    : [],
  forms: isExample && index === 1 ? {
    bebe2: { name: 'Koromon', type: 'Livre', element: 'Fogo', element2: '', photo: '', attacks: [{ id: 'k1', name: 'Bolhas', dice: '1d4', attr: 'espirito', pvin: 0, element: 'Fogo', action: 'Padrão', desc: 'Ataque básico.' }] },
    novato: { name: 'Agumon', type: 'Vacina', element: 'Fogo', element2: '', photo: '', attacks: FALLBACK_DIGIMONS[0].attacks },
    campeao: { name: 'Greymon', type: 'Vacina', element: 'Fogo', element2: '', photo: '', attacks: FALLBACK_DIGIMONS[2].attacks },
    perfeito: { name: 'MetalGreymon', type: 'Vacina', element: 'Fogo', element2: 'Metal', photo: '', attacks: [{ id: 'mg1', name: 'Giga Destruidor', dice: '4d10', attr: 'espirito', pvin: 6, element: 'Fogo', action: 'Padrão', desc: 'Dispara mísseis do peito.' }] },
    mega: { name: 'WarGreymon', type: 'Vacina', element: 'Fogo', element2: 'Metal', photo: '', attacks: FALLBACK_DIGIMONS[3].attacks }
  } : {
    bebe2: { name: 'Bebê II', type: 'Livre', element: 'Neutro', element2: '', photo: '', attacks: [] },
    novato: { name: index === 1 ? 'Parceiro Novato' : 'Parceiro 2', type: 'Vacina', element: 'Neutro', element2: '', photo: '', attacks: [] },
    campeao: { name: 'Forma Campeão', type: 'Vacina', element: 'Neutro', element2: '', photo: '', attacks: [] },
    perfeito: { name: 'Forma Perfeita', type: 'Vacina', element: 'Neutro', element2: '', photo: '', attacks: [] },
    mega: { name: 'Forma Mega', type: 'Vacina', element: 'Neutro', element2: '', photo: '', attacks: [] }
  },
  armor: { ...FALLBACK_ARMOR[0], element2: '' },
  jogress: { ...FALLBACK_JOGRESS[0], element2: '' },
  burst: { ...FALLBACK_BURST[0], element2: '', turnsLeft: 3, ruinMode: false }
});

const createExampleSheet = () => ({
  id: 'sheet-' + Date.now(),
  updatedAt: Date.now(),
  tamer: {
    name: 'Tai Kamiya',
    player: 'Jogador 1',
    photo: '',
    level: 5,
    xp: 3200,
    archetype: 'O Líder Nato',
    attrs: { coragem: 3, intelecto: 1, coracao: 2 },
    bonuses: { def: 0, speed: 0 },
    hpCurrent: 31,
    hpTemp: 0,
    pvinCurrent: 24,
    trainedSkills: ['atletismo', 'diplomacia', 'percepcao', 'vontade', 'trato'],
    powers: [FALLBACK_POWERS[0], FALLBACK_POWERS[2], FALLBACK_POWERS[3]],
    conditions: []
  },
  digimons: [createDigimonTemplate(true, 1), createDigimonTemplate(false, 2)],
  inventory: {
    bits: 1000,
    activePlugin: '',
    items: [
      { id: 'i1', name: 'Digivice S-Model', qty: 1, space: 0, category: 'Item-Chave', desc: 'Canaliza PVin e permite Digievolução.' },
      { id: 'i2', name: 'Disco de Recuperação P', qty: 2, space: 1, category: 'Consumível', desc: 'Restaura 2d6 + 4 PV.' }
    ]
  },
  lore: {
    appearance: 'Cabelos espetados, óculos de aviador na testa e jaqueta azul tech.',
    personality: 'Impulsivo, leal aos amigos e sempre pronto para proteger seu parceiro.',
    history: 'Encontrou seu Digivice durante uma anomalia elétrica no metrô.',
    digivice: 'Modelo S-01 Ciano com pulseira reforçada.',
    notes: ''
  },
  sessions: [
    { id: 's1', date: '2026-12-01', title: 'Sessão 01 - O Despertar na Rede', xp: 300, bits: 250, applied: true }
  ]
});

const createBlankSheet = (name = 'Novo Domador') => ({
  id: 'sheet-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
  updatedAt: Date.now(),
  tamer: {
    name, player: '', photo: '', level: 1, xp: 0, archetype: 'O Gênio da Rede',
    attrs: { coragem: 1, intelecto: 2, coracao: 2 },
    bonuses: { def: 0, speed: 0 },
    hpCurrent: 13, hpTemp: 0, pvinCurrent: 22,
    trainedSkills: [], powers: [], conditions: []
  },
  digimons: [createDigimonTemplate(false, 1), createDigimonTemplate(false, 2)],
  inventory: { bits: 1000, activePlugin: '', items: [{ id: 'i1', name: 'Digivice', qty: 1, space: 0, category: 'Item-Chave', desc: 'Dispositivo digital.' }] },
  lore: { appearance: '', personality: '', history: '', digivice: '', notes: '' },
  sessions: []
});

// ============================================================================
// ROLAGEM DE DADOS
// ============================================================================
const rollDie = (sides) => Math.floor(Math.random() * sides) + 1;

const previewDamageRoll = (diceStr, totalDiceMod = 0, flatBonus = 0) => {
  const match = String(diceStr || '').trim().match(/(\d+)d(\d+)/i);
  if (!match) {
    return {
      hasDice: false,
      baseCount: 0,
      finalCount: 0,
      sides: 0,
      isMinDamage: false,
      fixedDmg: 0,
      formula: 'Habilidade de Efeito (sem dados de dano)'
    };
  }
  const baseCount = parseInt(match[1], 10);
  const sides = parseInt(match[2], 10);
  const finalCount = baseCount + totalDiceMod;
  const bonusNum = Number(flatBonus) || 0;
  if (finalCount <= 0) {
    const fixedDmg = Math.max(1, bonusNum);
    return {
      hasDice: true,
      baseCount,
      finalCount: 0,
      sides,
      isMinDamage: true,
      fixedDmg,
      formula: `${fixedDmg} (dano fixo — raspão)`
    };
  }
  const bonusStr = bonusNum >= 0 ? ` + ${bonusNum}` : ` - ${Math.abs(bonusNum)}`;
  return {
    hasDice: true,
    baseCount,
    finalCount,
    sides,
    isMinDamage: false,
    fixedDmg: 0,
    formula: `${finalCount}d${sides}${bonusStr}`
  };
};

const parseAndRollDice = (diceStr, extraDiceMod = 0, flatBonus = 0) => {
  const match = String(diceStr || '').trim().match(/(\d+)d(\d+)/i);
  const bonusNum = Number(flatBonus) || 0;
  if (!match) {
    return {
      hasDice: false,
      rolls: [],
      sides: 6,
      finalCount: 0,
      isMinDamage: false,
      total: Math.max(1, bonusNum),
      formula: `${diceStr || 'Efeito'}`
    };
  }
  const baseCount = parseInt(match[1], 10);
  const sides = parseInt(match[2], 10);
  const finalCount = baseCount + extraDiceMod;

  if (finalCount <= 0) {
    const minTotal = Math.max(1, bonusNum);
    return {
      hasDice: true,
      rolls: [],
      sides,
      finalCount: 0,
      isMinDamage: true,
      total: minTotal,
      formula: `0 dados (Raspão) → ${minTotal} de dano fixo`
    };
  }
  const rolls = Array.from({ length: finalCount }, () => rollDie(sides));
  const sum = rolls.reduce((a, b) => a + b, 0);
  return {
    hasDice: true,
    rolls,
    sides,
    finalCount,
    isMinDamage: false,
    total: Math.max(1, sum + bonusNum),
    formula: `${finalCount}d${sides}${bonusNum >= 0 ? ` + ${bonusNum}` : ` - ${Math.abs(bonusNum)}`}`
  };
};

// ============================================================================
// COMPONENTE DE RETRATO AUTOMÁTICO DO DIGIMON (PLANILHA -> DIGI-API -> FALLBACK)
// ============================================================================
function DigimonPortrait({ name, customPhoto, onUpload, onUrlChange }) {
  const [apiPhoto, setApiPhoto] = useState('');
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (isValidImageUrl(customPhoto)) {
      setApiPhoto('');
      return;
    }
    const cleanName = String(name || '').trim();
    if (!cleanName || cleanName.length < 3) {
      setApiPhoto('');
      return;
    }
    const key = normalizeText(cleanName);
    if (digiApiImageCache[key]) {
      setApiPhoto(digiApiImageCache[key]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      fetch(`https://digi-api.com/api/v1/digimon/${encodeURIComponent(cleanName)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (cancelled) return;
          const img = data?.images?.[0]?.href || '';
          if (img) {
            digiApiImageCache[key] = img;
            setApiPhoto(img);
          } else {
            setApiPhoto('');
          }
        })
        .catch(() => { if (!cancelled) setApiPhoto(''); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 450);

    return () => { cancelled = true; clearTimeout(timer); };
  }, [name, customPhoto]);

  const finalSrc = isValidImageUrl(customPhoto) ? customPhoto : apiPhoto;

  return (
    <div className="relative group w-28 h-28 sm:w-32 sm:h-32 shrink-0 rounded-2xl bg-slate-950 border-2 border-cyan-500/40 overflow-hidden flex items-center justify-center shadow-lg shadow-cyan-500/10">
      {finalSrc ? (
        <img src={finalSrc} alt={name} className="w-full h-full object-contain bg-slate-900/60 p-1" />
      ) : (
        <div className="text-center p-2">
          <Cpu className={`w-8 h-8 mx-auto text-cyan-500/50 ${loading ? 'animate-spin' : ''}`} />
          <span className="text-[10px] text-slate-500 block mt-1">{loading ? 'Buscando...' : 'Sem Arte'}</span>
        </div>
      )}
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        title="Enviar foto personalizada"
        className="absolute bottom-1.5 right-1.5 p-1.5 rounded-lg bg-slate-950/90 hover:bg-cyan-600 text-cyan-300 hover:text-white border border-cyan-500/40 transition shadow"
      >
        <Camera className="w-3.5 h-3.5" />
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const compressed = await compressImageFile(f, 250);
            onUpload(compressed);
          } catch (err) {
            console.error(err);
          }
          e.target.value = '';
        }}
      />
    </div>
  );
}

// ============================================================================
// COMPONENTE PRINCIPAL: APP
// ============================================================================
export default function App() {
  // Auth & Fichas
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(Boolean(auth));
  const [guestMode, setGuestMode] = useState(!auth);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState('local');
  const [sheets, setSheets] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_SHEETS_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignora erro de leitura do localStorage
    }
    return [createExampleSheet()];
  });
  const [activeSheetId, setActiveSheetId] = useState(null);

  // Mesas / Aventuras (Mestre e Jogadores)
  const [campaigns, setCampaigns] = useState([]);
  const [activeCampaignId, setActiveCampaignId] = useState(null);
  const [campaignView, setCampaignView] = useState('dashboard'); // 'dashboard' | 'sheet' | 'board'
  const [campaignSheets, setCampaignSheets] = useState([]);
  const [activeCampaignSheetId, setActiveCampaignSheetId] = useState(null);
  const [campaignRolls, setCampaignRolls] = useState([]);
  const [boardScenes, setBoardScenes] = useState(() => [createDefaultScene()]);
  const [activeSceneId, setActiveSceneId] = useState(DEFAULT_SCENE_ID);
  const [playersCanMove, setPlayersCanMove] = useState(true);
  const [boardTokens, setBoardTokens] = useState([]);
  const [boardSheetDrawerOpen, setBoardSheetDrawerOpen] = useState(false);
  const [boardChatOpen, setBoardChatOpen] = useState(true);
  const [campaignsModalOpen, setCampaignsModalOpen] = useState(false);

  // Catálogos Ao Vivo (9 abas)
  const [catalogs, setCatalogs] = useState({
    digimons: { items: FALLBACK_DIGIMONS, live: false },
    poderes: { items: FALLBACK_POWERS, live: false },
    itens: { items: FALLBACK_ITEMS, live: false },
    arquetipos: { items: FALLBACK_ARCHETYPES, live: false },
    passivas: { items: FALLBACK_PASSIVES, live: false },
    condicoes: { items: FALLBACK_CONDITIONS, live: false },
    armor: { items: FALLBACK_ARMOR, live: false },
    jogress: { items: FALLBACK_JOGRESS, live: false },
    burst: { items: FALLBACK_BURST, live: false }
  });
  const [extraCsvUrls, setExtraCsvUrls] = useState([]);
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);

  // Bestiário Oficial Ao Vivo (5 abas: Bebê, Rookie, Champion, Ultimate, Mega)
  const [bestiary, setBestiary] = useState([]);
  const [isSyncingBestiary, setIsSyncingBestiary] = useState(false);
  const [bestiaryLastSync, setBestiaryLastSync] = useState(null);

  // Navegação e UI
  const [activeTab, setActiveTab] = useState('tamer');
  const [activeDigimonIdx, setActiveDigimonIdx] = useState(0);
  const [autoEvoCost, setAutoEvoCost] = useState(true);
  const [targetType, setTargetType] = useState('');
  const [targetElement, setTargetElement] = useState('');
  const [targetElement2, setTargetElement2] = useState('');
  const [expandedArchetype, setExpandedArchetype] = useState(true);

  // Rolador & Log
  const [rollMode, setRollMode] = useState('normal');
  const [combatLog, setCombatLog] = useState([
    {
      id: 'init',
      time: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
      type: 'info',
      title: 'Digivice Online',
      detail: 'Sincronizando planilhas do Google Sheets... Clique em qualquer atributo, perícia ou golpe para rolar!'
    }
  ]);
  const [mobileRollerOpen, setMobileRollerOpen] = useState(false);
  const [dice3dEnabled, setDice3dEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_DICE3D_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [activeDiceAnim, setActiveDiceAnim] = useState(null);

  // Modais
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [sheetsModalOpen, setSheetsModalOpen] = useState(false);
  const [catalogPicker, setCatalogPicker] = useState(null); // { type: 'digimons'|'armor'|'jogress'|'burst'|'poderes'|'itens'|'passivas', search: '' }
  const [damageRollModal, setDamageRollModal] = useState(null); // { atk, selectedMod }
  const [confirmModal, setConfirmModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [newCsvUrlInput, setNewCsvUrlInput] = useState('');

  // Inputs de formulários
  const [newItem, setNewItem] = useState({ name: '', qty: 1, space: 1, category: 'Consumível', desc: '' });
  const [catalogQtyMap, setCatalogQtyMap] = useState({});
  const [bitsDelta, setBitsDelta] = useState('');
  const [newSession, setNewSession] = useState({ date: new Date().toISOString().slice(0, 10), title: '', xp: '', bits: '' });
  const [autoApplySession, setAutoApplySession] = useState(true);
  const [tamerPhotoUrlInput, setTamerPhotoUrlInput] = useState('');
  const [showTamerUrlBox, setShowTamerUrlBox] = useState(false);

  const fileInputRef = useRef(null);
  const tamerPhotoRef = useRef(null);
  const manualCsvRef = useRef(null);
  const saveTimeoutRef = useRef(null);
  const pendingSaveRef = useRef(null);
  const lastLocalSaveAtRef = useRef({});
  const campaignLogCtxRef = useRef({ campaignId: null, userId: null, isGM: false, actorName: 'Domador' });
  const dice3dEnabledRef = useRef(dice3dEnabled);
  const animatedRollIdsRef = useRef(new Set());
  const rollsInitializedRef = useRef(false);
  const boardTokensRef = useRef([]);
  const latestVttStateDocIdRef = useRef(null);
  const latestSceneMetaDocIdsRef = useRef({});
  const latestSceneMapDocIdsRef = useRef({});
  const latestSceneFogDocIdsRef = useRef({});
  const activeSceneIdRef = useRef(DEFAULT_SCENE_ID);
  useEffect(() => {
    boardTokensRef.current = boardTokens;
  }, [boardTokens]);
  useEffect(() => {
    activeSceneIdRef.current = activeSceneId;
  }, [activeSceneId]);

  useEffect(() => {
    dice3dEnabledRef.current = dice3dEnabled;
    try {
      localStorage.setItem(LOCAL_DICE3D_KEY, String(dice3dEnabled));
    } catch {
      // ignora erro de localStorage
    }
  }, [dice3dEnabled]);

  const showToast = useCallback((msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const addLog = useCallback((entry) => {
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const ctx = campaignLogCtxRef.current;
    const fullEntry = {
      id: `${Date.now()}-${Math.floor(Math.random() * 9999)}`,
      time,
      createdAt: Date.now(),
      ...entry
    };
    setCombatLog((prev) => [fullEntry, ...prev].slice(0, 60));

    // Dispara a animação 3D local quando houver dados na rolagem
    if (dice3dEnabledRef.current && entry.dice3d) {
      animatedRollIdsRef.current.add(fullEntry.id);
      if (animatedRollIdsRef.current.size > 120) {
        const firstId = animatedRollIdsRef.current.values().next().value;
        animatedRollIdsRef.current.delete(firstId);
      }
      setActiveDiceAnim({
        ...fullEntry,
        actorName: ctx.campaignId ? ctx.actorName : (entry.actorName || ctx.actorName),
        isGM: Boolean(ctx.isGM)
      });
    }

    // Envia rolagens e mensagens de chat para o Log Compartilhado da Mesa quando estiver em uma aventura
    if (ctx.campaignId && ctx.userId && db && entry.type !== 'info') {
      const rollDoc = {
        ...fullEntry,
        userId: ctx.userId,
        actorName: ctx.actorName,
        isGM: Boolean(ctx.isGM)
      };
      setDoc(
        doc(db, 'artifacts', appId, 'campaigns', ctx.campaignId, 'rolls', fullEntry.id),
        sanitizeForFirestore(rollDoc)
      ).catch((err) => console.warn('Erro ao enviar evento para a mesa:', err));
    }
  }, []);

  const handleSendChatMessage = useCallback((text) => {
    const clean = String(text || '').trim();
    if (!clean) return;
    const ctx = campaignLogCtxRef.current;
    addLog({
      type: 'chat',
      title: ctx.actorName,
      detail: clean,
      isGM: Boolean(ctx.isGM)
    });
  }, [addLog]);

  // ============================================================================
  // SINCRONIZAÇÃO AO VIVO COM AS PLANILHAS DO GOOGLE SHEETS
  // ============================================================================
  const syncAllSheets = useCallback(async (urlsOverride = null) => {
    setIsSyncingSheets(true);
    const allUrls = [...DEFAULT_SHEET_URLS, ...(urlsOverride || extraCsvUrls)];
    let liveCount = 0;

    try {
      const results = await Promise.allSettled(
        allUrls.map((url) =>
          fetch(url)
            .then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))))
            .then((text) => classifyAndParseCSV(text, url))
        )
      );

      setCatalogs((prev) => {
        const next = { ...prev };
        results.forEach((res) => {
          if (res.status === 'fulfilled' && res.value && res.value.items.length > 0) {
            next[res.value.key] = { items: res.value.items, live: true };
            liveCount++;
          }
        });
        return next;
      });

      const now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      setLastSyncTime(now);
      if (liveCount > 0) {
        addLog({ type: 'info', title: 'Planilhas Sincronizadas', detail: `${liveCount} abas atualizadas ao vivo do Google Sheets às ${now}.` });
      }
    } catch (err) {
      console.error('Erro na sincronização:', err);
    } finally {
      setIsSyncingSheets(false);
    }
  }, [extraCsvUrls, addLog]);

  const syncBestiary = useCallback(async (silent = false) => {
    setIsSyncingBestiary(true);
    try {
      const results = await Promise.allSettled(
        BESTIARY_TABS.map((tab) => {
          const url = `https://docs.google.com/spreadsheets/d/${BESTIARY_SPREADSHEET_ID}/gviz/tq?tqx=out:csv&headers=0&sheet=${encodeURIComponent(tab.sheet)}&_t=${Date.now()}`;
          return fetch(url)
            .then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))))
            .then((text) => parseBestiarySheetCSV(text, tab.label, tab.defaultSize));
        })
      );
      const merged = [];
      results.forEach((res) => {
        if (res.status === 'fulfilled' && Array.isArray(res.value)) {
          merged.push(...res.value);
        }
      });
      if (merged.length > 0) {
        setBestiary(merged);
        const now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        setBestiaryLastSync(now);
        if (!silent) showToast(`Bestiário sincronizado: ${merged.length} criaturas ao vivo!`, 'success');
      } else if (!silent) {
        showToast('Não foi possível ler criaturas do Bestiário agora.', 'error');
      }
    } catch (err) {
      console.error('Erro ao sincronizar Bestiário:', err);
      if (!silent) showToast('Erro ao conectar ao Bestiário no Google Sheets.', 'error');
    } finally {
      setIsSyncingBestiary(false);
    }
  }, [showToast]);

  useEffect(() => {
    syncAllSheets();
    syncBestiary(true);
  }, []);

  // ============================================================================
  // FIREBASE AUTH & FIRESTORE (LOGIN GOOGLE / E-MAIL + NUVEM PRIVADA)
  // ============================================================================
  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }

    if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
      signInWithCustomToken(auth, __initial_auth_token).catch((err) => {
        console.error('Auth token erro:', err);
      });
    }

    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
      if (u) {
        setGuestMode(false);
        setAuthModalOpen(false);
      } else {
        setSyncStatus('local');
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user || !db) return;
    setSyncStatus('saving');
    const colRef = collection(db, 'artifacts', appId, 'users', user.uid, 'sheets');
    const unsub = onSnapshot(
      colRef,
      (snapshot) => {
        const loaded = [];
        snapshot.forEach((d) => loaded.push({ ...d.data(), id: d.id }));
        loaded.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        if (loaded.length > 0) {
          setSheets((prev) => {
            const prevById = new Map(prev.map((s) => [s.id, s]));
            return loaded.map((remote) => {
              const localTs = lastLocalSaveAtRef.current[remote.id] || 0;
              const localVer = prevById.get(remote.id);
              if (localVer && localTs > (remote.updatedAt || 0)) {
                return localVer;
              }
              return remote;
            });
          });
          setActiveSheetId((prev) => (prev && loaded.some((s) => s.id === prev) ? prev : loaded[0].id));
          setSyncStatus('saved');
        } else {
          // Primeira vez na nuvem: cria ficha inicial (ou aproveita ficha local existente)
          const starter = createExampleSheet();
          setSheets([starter]);
          setActiveSheetId(starter.id);
          setDoc(
            doc(db, 'artifacts', appId, 'users', user.uid, 'sheets', starter.id),
            sanitizeForFirestore(starter)
          )
            .then(() => setSyncStatus('saved'))
            .catch((err) => {
              console.error('Erro ao criar ficha inicial no Firestore:', err);
              setSyncStatus('error');
            });
        }
      },
      (err) => {
        console.error('Erro ao sincronizar Firestore:', err);
        setSyncStatus('error');
        if (err?.code === 'permission-denied') {
          showToast('Sem permissão no Firestore. Verifique as Regras publicadas no Firebase.', 'error');
        }
      }
    );
    return () => unsub();
  }, [user, showToast]);

  // Escuta todas as Mesas em que o usuário participa (como Mestre ou Jogador)
  useEffect(() => {
    if (!user || !db) {
      setCampaigns([]);
      setActiveCampaignId(null);
      return;
    }
    const q = query(
      collection(db, 'artifacts', appId, 'campaigns'),
      where('memberIds', 'array-contains', user.uid)
    );
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list = [];
        snapshot.forEach((d) => list.push({ ...d.data(), id: d.id }));
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setCampaigns(list);
        setActiveCampaignId((prev) => (prev && list.some((c) => c.id === prev) ? prev : null));
      },
      (err) => {
        console.error('Erro ao carregar mesas:', err);
      }
    );
    return () => unsub();
  }, [user]);

  const activeCampaign = useMemo(
    () => campaigns.find((c) => c.id === activeCampaignId) || null,
    [campaigns, activeCampaignId]
  );

  const isGM = Boolean(activeCampaign && user && activeCampaign.gmId === user.uid);

  // Escuta fichas e rolagens da Mesa ativa em tempo real
  useEffect(() => {
    if (!activeCampaign || !user || !db) {
      setCampaignSheets([]);
      setCampaignRolls([]);
      setBoardScenes([createDefaultScene()]);
      setActiveSceneId(DEFAULT_SCENE_ID);
      setPlayersCanMove(true);
      setBoardTokens([]);
      return;
    }

    // Mestre lê todas as fichas da mesa; Jogador lê apenas as próprias (Opção B)
    const sheetsCol = collection(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'sheets');
    const sheetsQuery = isGM ? sheetsCol : query(sheetsCol, where('ownerId', '==', user.uid));

    const unsubSheets = onSnapshot(
      sheetsQuery,
      (snapshot) => {
        const list = [];
        snapshot.forEach((d) => list.push({ ...d.data(), id: d.id }));
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setCampaignSheets((prev) => {
          const prevById = new Map(prev.map((s) => [s.id, s]));
          return list.map((remote) => {
            const localTs = lastLocalSaveAtRef.current[remote.id] || 0;
            const localVer = prevById.get(remote.id);
            if (localVer && localTs > (remote.updatedAt || 0)) {
              return localVer;
            }
            return remote;
          });
        });
        setActiveCampaignSheetId((prev) => (prev && list.some((s) => s.id === prev) ? prev : null));
      },
      (err) => {
        console.error('Erro ao carregar fichas da mesa:', err);
        if (err?.code === 'permission-denied') {
          showToast('Atualize as Regras do Firestore no Firebase para liberar as Mesas.', 'error');
        }
      }
    );

    rollsInitializedRef.current = false;
    latestVttStateDocIdRef.current = null;
    latestSceneMetaDocIdsRef.current = {};
    latestSceneMapDocIdsRef.current = {};
    latestSceneFogDocIdsRef.current = {};
    const rollsCol = collection(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls');
    const unsubRolls = onSnapshot(
      rollsCol,
      (snapshot) => {
        const list = [];
        let latestVttState = null;
        const sceneMetaMap = new Map();
        const sceneMapImageMap = new Map();
        const sceneFogMap = new Map();
        const tokenByKey = new Map();

        snapshot.forEach((d) => {
          const data = d.data();
          const docId = d.id;
          const ts = Number(data?.updatedAt || data?.createdAt || 0);

          if (data?.type === 'board_vtt_state' || docId.startsWith('__vttst_')) {
            if (!latestVttState || ts >= latestVttState._ts) {
              latestVttState = { ...data, _docId: docId, _ts: ts };
            }
          } else if (data?.type === 'board_scene_meta' || docId.startsWith('__scmeta_')) {
            const scId = data?.sceneId || DEFAULT_SCENE_ID;
            const prev = sceneMetaMap.get(scId);
            if (!prev || ts >= prev._ts) {
              sceneMetaMap.set(scId, { ...data, sceneId: scId, _docId: docId, _ts: ts });
            }
          } else if (data?.type === 'board_scene_map' || docId.startsWith('__scmap_')) {
            const scId = data?.sceneId || DEFAULT_SCENE_ID;
            const prev = sceneMapImageMap.get(scId);
            if (!prev || ts >= prev._ts) {
              sceneMapImageMap.set(scId, { ...data, sceneId: scId, _docId: docId, _ts: ts });
            }
          } else if (data?.type === 'board_scene_fog' || docId.startsWith('__scfog_')) {
            const scId = data?.sceneId || DEFAULT_SCENE_ID;
            const prev = sceneFogMap.get(scId);
            if (!prev || ts >= prev._ts) {
              sceneFogMap.set(scId, { ...data, sceneId: scId, _docId: docId, _ts: ts });
            }
          } else if (data?.type === 'board_map' || docId.startsWith('__bmap_')) {
            // Retrocompatibilidade com mapa único anterior -> Cena Principal
            const prev = sceneMapImageMap.get(DEFAULT_SCENE_ID);
            if (!prev || ts >= prev._ts) {
              sceneMapImageMap.set(DEFAULT_SCENE_ID, { ...data, sceneId: DEFAULT_SCENE_ID, _docId: docId, _ts: ts });
            }
          } else if (data?.type === 'board_grid' || docId.startsWith('__bgrid_')) {
            const prev = sceneMetaMap.get(DEFAULT_SCENE_ID);
            if (!prev || ts >= prev._ts) {
              sceneMetaMap.set(DEFAULT_SCENE_ID, { name: 'Cena Principal', ...data, sceneId: DEFAULT_SCENE_ID, _docId: docId, _ts: ts });
            }
            if (data?.playersCanMove !== undefined && (!latestVttState || ts >= latestVttState._ts)) {
              latestVttState = { ...(latestVttState || {}), playersCanMove: data.playersCanMove, _docId: latestVttState?._docId || null, _ts: ts };
            }
          } else if (docId === '__board_map__' || data?.type === 'board_config') {
            const prevMeta = sceneMetaMap.get(DEFAULT_SCENE_ID);
            if (!prevMeta || ts >= prevMeta._ts) {
              sceneMetaMap.set(DEFAULT_SCENE_ID, { name: 'Cena Principal', ...data, sceneId: DEFAULT_SCENE_ID, _docId: docId, _ts: ts });
            }
            if (data?.mapImage !== undefined) {
              const prevMap = sceneMapImageMap.get(DEFAULT_SCENE_ID);
              if (!prevMap || ts >= prevMap._ts) {
                sceneMapImageMap.set(DEFAULT_SCENE_ID, { mapImage: data.mapImage, sceneId: DEFAULT_SCENE_ID, _docId: docId, _ts: ts });
              }
            }
          } else if (data?.type === 'board_token' || docId.startsWith('__token_') || docId.startsWith('__tkev_')) {
            const logicalId = data?.tokenId || docId;
            const prev = tokenByKey.get(logicalId);
            if (!prev || ts >= prev._ts) {
              tokenByKey.set(logicalId, {
                ...data,
                id: logicalId,
                tokenId: logicalId,
                sceneId: data?.sceneId || DEFAULT_SCENE_ID,
                _docId: docId,
                _ts: ts
              });
            }
          } else {
            list.push({ ...data, id: docId });
          }
        });

        latestVttStateDocIdRef.current = latestVttState?._docId || null;
        const nextMetaDocIds = {};
        const nextMapDocIds = {};
        const nextFogDocIds = {};
        const allSceneIds = new Set([DEFAULT_SCENE_ID, ...sceneMetaMap.keys(), ...sceneMapImageMap.keys(), ...sceneFogMap.keys()]);
        const assembledScenes = [];

        allSceneIds.forEach((scId) => {
          const meta = sceneMetaMap.get(scId);
          const mapEv = sceneMapImageMap.get(scId);
          const fogEv = sceneFogMap.get(scId);
          if (meta?._docId) nextMetaDocIds[scId] = meta._docId;
          if (mapEv?._docId) nextMapDocIds[scId] = mapEv._docId;
          if (fogEv?._docId) nextFogDocIds[scId] = fogEv._docId;
          if (meta?.deleted) return;
          const fallbackCols = meta?.cols ?? 20;
          const fallbackGridSize = meta?.gridSize ?? Math.max(24, Math.min(180, Math.round(1200 / Math.max(6, fallbackCols))));
          assembledScenes.push(createDefaultScene({
            id: scId,
            name: meta?.name || (scId === DEFAULT_SCENE_ID ? 'Cena Principal' : 'Nova Cena'),
            showGrid: meta?.showGrid !== undefined ? meta.showGrid : true,
            cols: fallbackCols,
            rows: meta?.rows ?? 14,
            gridSize: fallbackGridSize,
            gridOffsetX: Number(meta?.gridOffsetX || 0),
            gridOffsetY: Number(meta?.gridOffsetY || 0),
            gridColor: meta?.gridColor || '#22d3ee',
            gridOpacity: meta?.gridOpacity ?? 0.32,
            cellMeters: meta?.cellMeters ?? 1.5,
            mapImage: mapEv !== undefined ? (mapEv.mapImage || '') : (meta?.mapImage || ''),
            mapAspect: Number(mapEv?.mapAspect || meta?.mapAspect || 0),
            fogEnabled: fogEv?.fogEnabled !== undefined ? Boolean(fogEv.fogEnabled) : false,
            fogPersist: fogEv?.fogPersist !== undefined ? Boolean(fogEv.fogPersist) : true,
            visionRadius: Number(fogEv?.visionRadius ?? 4),
            revealedCells: Array.isArray(fogEv?.revealedCells) ? fogEv.revealedCells : [],
            createdAt: meta?.createdAt || mapEv?.createdAt || (scId === DEFAULT_SCENE_ID ? 0 : 1),
            updatedAt: Math.max(meta?._ts || 0, mapEv?._ts || 0, fogEv?._ts || 0)
          }));
        });

        if (assembledScenes.length === 0) {
          assembledScenes.push(createDefaultScene());
        }
        assembledScenes.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

        latestSceneMetaDocIdsRef.current = nextMetaDocIds;
        latestSceneMapDocIdsRef.current = nextMapDocIds;
        latestSceneFogDocIdsRef.current = nextFogDocIds;

        const targetActiveSceneId =
          latestVttState?.activeSceneId && assembledScenes.some((s) => s.id === latestVttState.activeSceneId)
            ? latestVttState.activeSceneId
            : assembledScenes[0].id;

        const activeTokens = Array.from(tokenByKey.values())
          .filter((tk) => !tk.deleted)
          .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));

        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        setBoardScenes(assembledScenes);
        setActiveSceneId(targetActiveSceneId);
        setPlayersCanMove(latestVttState?.playersCanMove !== undefined ? Boolean(latestVttState.playersCanMove) : true);
        setBoardTokens(activeTokens);

        if (!rollsInitializedRef.current) {
          // Marca o histórico já existente para não animar rolagens antigas ao abrir a mesa
          list.forEach((item) => animatedRollIdsRef.current.add(item.id));
          rollsInitializedRef.current = true;
        } else if (dice3dEnabledRef.current && list.length > 0) {
          const newest = list[0];
          const isFresh = Date.now() - (newest.createdAt || 0) < 12000;
          if (newest.dice3d && isFresh && !animatedRollIdsRef.current.has(newest.id)) {
            animatedRollIdsRef.current.add(newest.id);
            setActiveDiceAnim(newest);
          }
        }

        setCampaignRolls(list.slice(0, 60));
      },
      (err) => console.warn('Erro ao carregar log/tabuleiro da mesa:', err)
    );

    return () => {
      unsubSheets();
      unsubRolls();
    };
  }, [activeCampaign, isGM, user, showToast]);

  // Persistência local automática quando estiver em Modo Local (sem login)
  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(LOCAL_SHEETS_KEY, JSON.stringify(sheets));
    } catch {
      // ignora limite de armazenamento local
    }
  }, [sheets, user]);

  useEffect(() => {
    if (!activeSheetId && sheets.length > 0) setActiveSheetId(sheets[0].id);
  }, [sheets, activeSheetId]);

  const activeCampaignSheet = useMemo(
    () => campaignSheets.find((s) => s.id === activeCampaignSheetId) || null,
    [campaignSheets, activeCampaignSheetId]
  );

  const isVttMode = Boolean(activeCampaign && campaignView === 'board');

  const isViewingCampaignSheet = Boolean(
    activeCampaign &&
    activeCampaignSheet &&
    (campaignView === 'sheet' || (campaignView === 'board' && boardSheetDrawerOpen))
  );

  // Opção B: Mestre apenas visualiza fichas de outros jogadores (somente o dono pode editar)
  const isReadOnly = Boolean(
    isViewingCampaignSheet && user && activeCampaignSheet?.ownerId !== user.uid
  );

  const currentSheet = useMemo(
    () => (isViewingCampaignSheet ? activeCampaignSheet : (sheets.find((s) => s.id === activeSheetId) || sheets[0])),
    [isViewingCampaignSheet, activeCampaignSheet, sheets, activeSheetId]
  );

  // Nome do remetente no feed/chat da mesa (Domador da mesa ou Mestre)
  const playerCampaignSheet = useMemo(
    () => (!isGM ? (activeCampaignSheet || campaignSheets[0] || null) : null),
    [isGM, activeCampaignSheet, campaignSheets]
  );

  const isSpeakingAsGM = Boolean(isGM && (!isViewingCampaignSheet || isReadOnly));

  const gmLabel = (() => {
    const dn = String(user?.displayName || '').trim();
    if (!dn) return 'Mestre';
    return /^mestre\b/i.test(dn) ? dn : `Mestre (${dn})`;
  })();

  const currentActorName = isSpeakingAsGM
    ? gmLabel
    : (playerCampaignSheet?.tamer?.name || currentSheet?.tamer?.name || user?.displayName || 'Domador');

  useEffect(() => {
    if (!isVttMode && boardSheetDrawerOpen) setBoardSheetDrawerOpen(false);
  }, [isVttMode, boardSheetDrawerOpen]);

  useEffect(() => {
    if (!boardSheetDrawerOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setBoardSheetDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [boardSheetDrawerOpen]);

  // Mantém referência atualizada para o log/chat compartilhado da mesa
  useEffect(() => {
    campaignLogCtxRef.current = {
      campaignId: activeCampaign?.id || null,
      userId: user?.uid || null,
      isGM: isSpeakingAsGM,
      actorName: currentActorName
    };
  }, [activeCampaign, user, isSpeakingAsGM, currentActorName]);

  const persistSheetNow = useCallback((payload) => {
    if (!payload || !db) return;
    const { isCampaign, campaignId, userId, sheet } = payload;
    if (!sheet?.id || !userId) return;

    if (isCampaign && campaignId) {
      setDoc(
        doc(db, 'artifacts', appId, 'campaigns', campaignId, 'sheets', sheet.id),
        sanitizeForFirestore(sheet)
      )
        .then(() => {
          setSyncStatus('saved');
          const linked = (boardTokensRef.current || []).filter(
            (tk) => !tk.deleted && tk.linkedSheetId === sheet.id && tk.ownerId === userId
          );
          linked.forEach((tk) => {
            const stats = computeSheetTokenStats(sheet, tk.linkedKind || 'tamer', tk.linkedDigimonIdx || 0);
            if (
              tk.hp !== stats.hp ||
              tk.hpMax !== stats.hpMax ||
              tk.hpTemp !== stats.hpTemp ||
              tk.pvin !== stats.pvin ||
              tk.pvinMax !== stats.pvinMax ||
              tk.name !== stats.name ||
              (stats.photo && tk.photo !== stats.photo)
            ) {
              const evNow = Date.now();
              const evDocId = `__tkev_${evNow}-${Math.floor(Math.random() * 9999)}`;
              const logicalTokenId = tk.tokenId || tk.id;
              const prevDocId = tk._docId;
              setDoc(
                doc(db, 'artifacts', appId, 'campaigns', campaignId, 'rolls', evDocId),
                sanitizeForFirestore({
                  ...tk,
                  id: evDocId,
                  tokenId: logicalTokenId,
                  type: 'board_token',
                  name: stats.name,
                  photo: stats.photo || tk.photo || '',
                  hp: stats.hp,
                  hpMax: stats.hpMax,
                  hpTemp: stats.hpTemp,
                  pvin: stats.pvin,
                  pvinMax: stats.pvinMax,
                  userId,
                  actorName: stats.name,
                  createdAt: tk.createdAt || evNow,
                  updatedAt: evNow
                })
              ).then(() => {
                if (prevDocId && prevDocId !== evDocId) {
                  deleteDoc(doc(db, 'artifacts', appId, 'campaigns', campaignId, 'rolls', prevDocId)).catch(() => {});
                }
              }).catch(() => {});
            }
          });
        })
        .catch((err) => {
          console.error('Erro ao salvar ficha na mesa:', err);
          setSyncStatus('error');
        });
    } else {
      setDoc(
        doc(db, 'artifacts', appId, 'users', userId, 'sheets', sheet.id),
        sanitizeForFirestore(sheet)
      )
        .then(() => setSyncStatus('saved'))
        .catch((err) => {
          console.error('Erro ao salvar ficha:', err);
          setSyncStatus('error');
        });
    }
  }, []);

  const flushPendingSave = useCallback(() => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }
    if (pendingSaveRef.current) {
      const toSave = pendingSaveRef.current;
      pendingSaveRef.current = null;
      persistSheetNow(toSave);
    }
  }, [persistSheetNow]);

  // Garante gravação imediata ao sair da ficha, trocar de aba/mesa ou fechar o navegador
  useEffect(() => {
    flushPendingSave();
  }, [activeSheetId, activeCampaignSheetId, activeCampaignId, campaignView, boardSheetDrawerOpen, flushPendingSave]);

  useEffect(() => {
    const onHide = () => flushPendingSave();
    window.addEventListener('beforeunload', onHide);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('beforeunload', onHide);
      document.removeEventListener('visibilitychange', onHide);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  const scheduleSheetSave = useCallback((payload) => {
    if (!db || !payload?.userId || !payload?.sheet?.id) return;
    // Se havia outra ficha pendente na fila, salva ela imediatamente antes de agendar a nova
    if (pendingSaveRef.current && pendingSaveRef.current.sheet?.id !== payload.sheet.id) {
      flushPendingSave();
    }
    pendingSaveRef.current = payload;
    setSyncStatus('saving');
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => {
      flushPendingSave();
    }, 250);
  }, [flushPendingSave]);

  const updateSheet = useCallback((updater) => {
    if (isReadOnly) {
      showToast('Modo Visualização do Mestre: apenas o dono pode editar esta ficha.', 'info');
      return;
    }

    if (isViewingCampaignSheet && activeCampaign && user && db) {
      setCampaignSheets((prev) => {
        const idx = prev.findIndex((s) => s.id === activeCampaignSheetId);
        if (idx === -1) return prev;
        // Clona profundamente antes de passar ao updater para evitar mutação em React/useMemo
        const cloned = JSON.parse(JSON.stringify(prev[idx]));
        const now = Date.now();
        const nextSheet = {
          ...(typeof updater === 'function' ? updater(cloned) : updater),
          ownerId: prev[idx].ownerId || user.uid,
          ownerName: prev[idx].ownerName || user.displayName || user.email?.split('@')[0] || 'Jogador',
          campaignId: activeCampaign.id,
          updatedAt: now
        };
        lastLocalSaveAtRef.current[nextSheet.id] = now;
        const nextList = [...prev];
        nextList[idx] = nextSheet;
        scheduleSheetSave({
          isCampaign: true,
          campaignId: activeCampaign.id,
          userId: user.uid,
          sheet: nextSheet
        });
        return nextList;
      });
      return;
    }

    setSheets((prev) => {
      const idx = prev.findIndex((s) => s.id === (activeSheetId || prev[0]?.id));
      if (idx === -1) return prev;
      const cloned = JSON.parse(JSON.stringify(prev[idx]));
      const now = Date.now();
      const nextSheet = {
        ...(typeof updater === 'function' ? updater(cloned) : updater),
        updatedAt: now
      };
      lastLocalSaveAtRef.current[nextSheet.id] = now;
      const nextList = [...prev];
      nextList[idx] = nextSheet;
      if (user && db) {
        scheduleSheetSave({
          isCampaign: false,
          campaignId: null,
          userId: user.uid,
          sheet: nextSheet
        });
      }
      return nextList;
    });
  }, [activeSheetId, activeCampaignSheetId, activeCampaign, isViewingCampaignSheet, isReadOnly, user, showToast, scheduleSheetSave]);

  const addNewSheet = useCallback((newSheet) => {
    setSheets((prev) => [newSheet, ...prev]);
    setActiveSheetId(newSheet.id);
    if (user && db) {
      setSyncStatus('saving');
      setDoc(
        doc(db, 'artifacts', appId, 'users', user.uid, 'sheets', newSheet.id),
        sanitizeForFirestore(newSheet)
      )
        .then(() => setSyncStatus('saved'))
        .catch(() => setSyncStatus('error'));
    }
  }, [user]);

  // ============================================================================
  // AÇÕES DAS MESAS / AVENTURAS (MESTRE & JOGADORES)
  // ============================================================================
  const handleCreateCampaign = useCallback(async (name, description = '', bannerImage = '') => {
    if (!user || !db) {
      showToast('Faça login na sua conta para criar uma Mesa.', 'error');
      return false;
    }
    const cleanName = String(name || '').trim();
    if (!cleanName) {
      showToast('Digite um nome para a aventura.', 'error');
      return false;
    }
    try {
      const inviteCode = generateInviteCode();
      const now = Date.now();
      const cleanBanner = isValidImageUrl(bannerImage) ? String(bannerImage).trim() : '';
      const campaignObj = {
        id: inviteCode,
        inviteCode,
        name: cleanName,
        description: String(description || '').trim(),
        bannerImage: cleanBanner,
        gmId: user.uid,
        gmName: user.displayName || user.email?.split('@')[0] || 'Mestre',
        memberIds: [user.uid],
        createdAt: now,
        updatedAt: now
      };
      await setDoc(doc(db, 'artifacts', appId, 'campaigns', inviteCode), sanitizeForFirestore(campaignObj));
      setActiveCampaignId(inviteCode);
      setCampaignView('dashboard');
      setCampaignsModalOpen(false);
      showToast(`Mesa "${cleanName}" criada! Código: ${inviteCode}`, 'success');
      return true;
    } catch (err) {
      console.error('Erro ao criar mesa:', err);
      showToast('Erro ao criar mesa. Confirme se publicou as novas Regras no Firestore.', 'error');
      return false;
    }
  }, [user, showToast]);

  const handleUpdateCampaignBanner = useCallback(async (campaignId, bannerImage = '') => {
    if (!user || !db || !campaignId) return false;
    const camp = campaigns.find((c) => c.id === campaignId);
    if (!camp || camp.gmId !== user.uid) {
      showToast('Apenas o Mestre pode alterar o banner da mesa.', 'error');
      return false;
    }
    const cleanBanner = bannerImage ? (isValidImageUrl(bannerImage) ? String(bannerImage).trim() : '') : '';
    if (bannerImage && !cleanBanner) {
      showToast('Informe uma imagem válida (upload ou link http/https).', 'error');
      return false;
    }
    try {
      await updateDoc(doc(db, 'artifacts', appId, 'campaigns', campaignId), {
        bannerImage: cleanBanner,
        updatedAt: Date.now()
      });
      showToast(cleanBanner ? 'Banner da mesa atualizado!' : 'Banner da mesa removido.', 'success');
      return true;
    } catch (err) {
      console.error('Erro ao atualizar banner da mesa:', err);
      showToast('Não foi possível atualizar o banner. Tente uma imagem menor.', 'error');
      return false;
    }
  }, [user, campaigns, showToast]);

  const handleJoinCampaign = useCallback(async (rawCode) => {
    if (!user || !db) {
      showToast('Faça login na sua conta para entrar em uma Mesa.', 'error');
      return false;
    }
    const code = String(rawCode || '').trim().toUpperCase();
    if (!code) {
      showToast('Digite o código de convite da mesa.', 'error');
      return false;
    }
    try {
      const campRef = doc(db, 'artifacts', appId, 'campaigns', code);
      const snap = await getDoc(campRef);
      if (!snap.exists()) {
        showToast('Mesa não encontrada. Confira o código de convite com o Mestre.', 'error');
        return false;
      }
      await updateDoc(campRef, {
        memberIds: arrayUnion(user.uid),
        updatedAt: Date.now()
      });
      setActiveCampaignId(code);
      setCampaignView('dashboard');
      setCampaignsModalOpen(false);
      showToast(`Você entrou na mesa "${snap.data().name}"!`, 'success');
      return true;
    } catch (err) {
      console.error('Erro ao entrar na mesa:', err);
      showToast('Não foi possível entrar na mesa. Verifique as Regras do Firestore.', 'error');
      return false;
    }
  }, [user, showToast]);

  const handleCreateCampaignSheet = useCallback(async (sourceSheet = null) => {
    if (!activeCampaign || !user || !db) return;
    try {
      const base = sourceSheet
        ? JSON.parse(JSON.stringify(sourceSheet))
        : createBlankSheet(user.displayName || 'Novo Domador');
      const newId = `csheet-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const payload = {
        ...base,
        id: newId,
        ownerId: user.uid,
        ownerName: user.displayName || user.email?.split('@')[0] || 'Jogador',
        campaignId: activeCampaign.id,
        updatedAt: Date.now()
      };
      await setDoc(
        doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'sheets', newId),
        sanitizeForFirestore(payload)
      );
      setActiveCampaignSheetId(newId);
      setCampaignView('sheet');
      setActiveTab('tamer');
      showToast(sourceSheet ? `"${base.tamer.name}" importada para a mesa!` : 'Nova ficha criada na mesa!', 'success');
    } catch (err) {
      console.error('Erro ao criar ficha na mesa:', err);
      showToast('Erro ao salvar ficha na mesa.', 'error');
    }
  }, [activeCampaign, user, showToast]);

  const handleDeleteCampaignSheet = useCallback((sheet) => {
    if (!activeCampaign || !user || !db) return;
    if (sheet.ownerId !== user.uid) {
      showToast('Apenas o dono da ficha pode excluí-la.', 'error');
      return;
    }
    setConfirmModal({
      title: 'Excluir Ficha da Mesa',
      message: `Excluir "${sheet.tamer?.name}" desta aventura permanentemente?`,
      onConfirm: async () => {
        try {
          await deleteDoc(doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'sheets', sheet.id));
          if (activeCampaignSheetId === sheet.id) {
            setActiveCampaignSheetId(null);
            setCampaignView('dashboard');
          }
          showToast('Ficha removida da mesa.', 'info');
        } catch {
          showToast('Erro ao excluir ficha da mesa.', 'error');
        } finally {
          setConfirmModal(null);
        }
      }
    });
  }, [activeCampaign, activeCampaignSheetId, user, showToast]);

  const handleLeaveOrDeleteCampaign = useCallback((camp) => {
    if (!user || !db) return;
    const ownerIsMe = camp.gmId === user.uid;
    setConfirmModal({
      title: ownerIsMe ? 'Excluir Mesa' : 'Sair da Mesa',
      message: ownerIsMe
        ? `Tem certeza que deseja excluir a mesa "${camp.name}"?`
        : `Deseja sair da mesa "${camp.name}"? Você poderá entrar de novo depois usando o código.`,
      onConfirm: async () => {
        try {
          const ref = doc(db, 'artifacts', appId, 'campaigns', camp.id);
          if (ownerIsMe) {
            await deleteDoc(ref);
          } else {
            await updateDoc(ref, { memberIds: arrayRemove(user.uid), updatedAt: Date.now() });
          }
          if (activeCampaignId === camp.id) {
            setActiveCampaignId(null);
            setCampaignView('dashboard');
          }
          showToast(ownerIsMe ? 'Mesa excluída.' : 'Você saiu da mesa.', 'info');
        } catch {
          showToast('Não foi possível concluir a ação.', 'error');
        } finally {
          setConfirmModal(null);
        }
      }
    });
  }, [activeCampaignId, user, showToast]);

  const handleCopyInviteCode = useCallback((code) => {
    navigator.clipboard?.writeText(code)
      .then(() => showToast(`Código ${code} copiado! Envie para os jogadores.`, 'success'))
      .catch(() => showToast(`Código da mesa: ${code}`, 'info'));
  }, [showToast]);

  // ============================================================================
  // AÇÕES DO TABULEIRO / CENAS / GRID TÁTICO (CREATE-ONLY — 100% ESTÁVEL)
  // ============================================================================
  const activeScene = useMemo(
    () => boardScenes.find((s) => s.id === activeSceneId) || boardScenes[0] || createDefaultScene(),
    [boardScenes, activeSceneId]
  );

  const boardConfig = useMemo(
    () => ({ ...activeScene, playersCanMove }),
    [activeScene, playersCanMove]
  );

  const activeSceneTokens = useMemo(
    () => boardTokens.filter((tk) => (tk.sceneId || DEFAULT_SCENE_ID) === activeScene.id),
    [boardTokens, activeScene.id]
  );

  const writeVttState = useCallback(async (nextActiveSceneId, nextPlayersCanMove) => {
    if (!activeCampaign || !user || !db || !isGM) return false;
    const now = Date.now();
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const prevDocId = latestVttStateDocIdRef.current;
    const docId = `__vttst_${now}-${Math.floor(Math.random() * 9999)}`;
    setActiveSceneId(nextActiveSceneId);
    setPlayersCanMove(Boolean(nextPlayersCanMove));
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', docId),
        sanitizeForFirestore({
          id: docId,
          type: 'board_vtt_state',
          title: 'Estado da Mesa',
          detail: 'Cena ativa / Permissões',
          time,
          createdAt: now,
          updatedAt: now,
          userId: user.uid,
          actorName: gmLabel,
          activeSceneId: nextActiveSceneId,
          playersCanMove: Boolean(nextPlayersCanMove)
        })
      );
      latestVttStateDocIdRef.current = docId;
      if (prevDocId && prevDocId !== docId) {
        deleteDoc(doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', prevDocId)).catch(() => {});
      }
      return true;
    } catch (err) {
      console.error('Erro ao atualizar estado da mesa:', err);
      showToast('Erro ao sincronizar estado da mesa.', 'error');
      return false;
    }
  }, [activeCampaign, user, isGM, gmLabel, showToast]);

  const handleUpdateBoardConfig = useCallback(async (patch, targetSceneId = null) => {
    if (!activeCampaign || !user || !db) return false;
    if (!isGM) {
      showToast('Apenas o Mestre pode alterar o mapa e a grade.', 'info');
      return false;
    }

    const scId = targetSceneId || activeScene.id;
    const baseScene = boardScenes.find((s) => s.id === scId) || activeScene;
    const now = Date.now();
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const hasPlayersCanMove = Object.prototype.hasOwnProperty.call(patch, 'playersCanMove');
    const hasMapChange = Object.prototype.hasOwnProperty.call(patch, 'mapImage');
    const metaPatch = { ...patch };
    delete metaPatch.mapImage;
    delete metaPatch.playersCanMove;
    const hasMetaChange = Object.keys(metaPatch).length > 0;

    if (hasMapChange || hasMetaChange) {
      setBoardScenes((prev) =>
        prev.map((sc) => (sc.id === scId ? { ...sc, ...patch, updatedAt: now } : sc))
      );
    }

    try {
      if (hasPlayersCanMove) {
        await writeVttState(activeScene.id, patch.playersCanMove);
      }

      if (hasMapChange) {
        const prevMapDocId = latestSceneMapDocIdsRef.current[scId];
        const mapDocId = `__scmap_${now}-${Math.floor(Math.random() * 9999)}`;
        await setDoc(
          doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', mapDocId),
          sanitizeForFirestore({
            id: mapDocId,
            type: 'board_scene_map',
            sceneId: scId,
            title: `Mapa: ${baseScene.name}`,
            detail: 'Atualização do mapa da cena',
            time,
            createdAt: now,
            updatedAt: now,
            userId: user.uid,
            actorName: gmLabel,
            mapImage: patch.mapImage || '',
            mapAspect: Number(patch.mapAspect ?? baseScene.mapAspect ?? 0)
          })
        );
        latestSceneMapDocIdsRef.current[scId] = mapDocId;
        if (prevMapDocId && prevMapDocId !== mapDocId) {
          deleteDoc(doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', prevMapDocId)).catch(() => {});
        }
      }

      if (hasMetaChange) {
        const prevMetaDocId = latestSceneMetaDocIdsRef.current[scId];
        const metaDocId = `__scmeta_${now + 1}-${Math.floor(Math.random() * 9999)}`;
        const nextMeta = {
          name: baseScene.name,
          showGrid: baseScene.showGrid,
          cols: baseScene.cols,
          rows: baseScene.rows,
          gridSize: baseScene.gridSize ?? 60,
          gridOffsetX: baseScene.gridOffsetX ?? 0,
          gridOffsetY: baseScene.gridOffsetY ?? 0,
          gridColor: baseScene.gridColor,
          gridOpacity: baseScene.gridOpacity,
          cellMeters: baseScene.cellMeters,
          mapAspect: baseScene.mapAspect || 0,
          ...metaPatch
        };
        await setDoc(
          doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', metaDocId),
          sanitizeForFirestore({
            id: metaDocId,
            type: 'board_scene_meta',
            sceneId: scId,
            title: `Cena: ${nextMeta.name}`,
            detail: 'Configuração da cena/grade',
            time,
            createdAt: baseScene.createdAt || now,
            updatedAt: now + 1,
            userId: user.uid,
            actorName: gmLabel,
            deleted: false,
            ...nextMeta
          })
        );
        latestSceneMetaDocIdsRef.current[scId] = metaDocId;
        if (prevMetaDocId && prevMetaDocId !== metaDocId) {
          deleteDoc(doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', prevMetaDocId)).catch(() => {});
        }
      }
      return true;
    } catch (err) {
      console.error('Erro ao salvar cena/tabuleiro:', err);
      showToast(`Erro ao salvar no Firebase (${err?.code || 'tamanho/permissão'}). Tente outra imagem ou URL.`, 'error');
      return false;
    }
  }, [activeCampaign, user, isGM, activeScene, boardScenes, gmLabel, writeVttState, showToast]);

  const handleCreateScene = useCallback(async (sceneName) => {
    if (!activeCampaign || !user || !db || !isGM) return false;
    const cleanName = String(sceneName || '').trim() || `Cena ${boardScenes.length + 1}`;
    const now = Date.now();
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const newSceneId = `scene-${now}-${Math.floor(Math.random() * 999)}`;
    const newScene = createDefaultScene({
      id: newSceneId,
      name: cleanName,
      createdAt: now,
      updatedAt: now
    });

    setBoardScenes((prev) => [...prev, newScene]);
    try {
      const metaDocId = `__scmeta_${now}-${Math.floor(Math.random() * 9999)}`;
      await setDoc(
        doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', metaDocId),
        sanitizeForFirestore({
          id: metaDocId,
          type: 'board_scene_meta',
          sceneId: newSceneId,
          title: `Nova Cena: ${cleanName}`,
          detail: 'Cena criada',
          time,
          userId: user.uid,
          actorName: gmLabel,
          deleted: false,
          ...newScene
        })
      );
      latestSceneMetaDocIdsRef.current[newSceneId] = metaDocId;
      await writeVttState(newSceneId, playersCanMove);
      showToast(`Cena "${cleanName}" criada e ativada para a mesa!`, 'success');
      return true;
    } catch (err) {
      console.error('Erro ao criar cena:', err);
      showToast('Não foi possível criar a cena.', 'error');
      return false;
    }
  }, [activeCampaign, user, isGM, boardScenes.length, gmLabel, playersCanMove, writeVttState, showToast]);

  const handleSelectScene = useCallback(async (sceneId) => {
    if (!isGM) return;
    const found = boardScenes.find((s) => s.id === sceneId);
    if (!found) return;
    const ok = await writeVttState(sceneId, playersCanMove);
    if (ok) showToast(`Cena "${found.name}" agora está AO VIVO para toda a mesa!`, 'success');
  }, [isGM, boardScenes, playersCanMove, writeVttState, showToast]);

  const handleRenameScene = useCallback(async (sceneId, newName) => {
    const clean = String(newName || '').trim();
    if (!clean) return;
    await handleUpdateBoardConfig({ name: clean }, sceneId);
    showToast(`Cena renomeada para "${clean}".`, 'success');
  }, [handleUpdateBoardConfig, showToast]);

  const handleDeleteScene = useCallback(async (scene) => {
    if (!activeCampaign || !user || !db || !isGM || !scene) return;
    if (boardScenes.length <= 1) {
      showToast('A mesa precisa ter pelo menos 1 cena.', 'info');
      return;
    }
    const now = Date.now();
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const remaining = boardScenes.filter((s) => s.id !== scene.id);
    const nextActive = activeScene.id === scene.id ? remaining[0].id : activeScene.id;
    const prevMetaDocId = latestSceneMetaDocIdsRef.current[scene.id];
    const prevMapDocId = latestSceneMapDocIdsRef.current[scene.id];

    setBoardScenes(remaining);
    try {
      const delDocId = `__scmeta_${now}-${Math.floor(Math.random() * 9999)}`;
      await setDoc(
        doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', delDocId),
        sanitizeForFirestore({
          id: delDocId,
          type: 'board_scene_meta',
          sceneId: scene.id,
          name: scene.name,
          title: `Cena removida: ${scene.name}`,
          detail: 'Cena excluída',
          time,
          createdAt: scene.createdAt || now,
          updatedAt: now,
          userId: user.uid,
          actorName: gmLabel,
          deleted: true
        })
      );
      const prevFogDocId = latestSceneFogDocIdsRef.current[scene.id];
      if (prevMetaDocId) deleteDoc(doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', prevMetaDocId)).catch(() => {});
      if (prevMapDocId) deleteDoc(doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', prevMapDocId)).catch(() => {});
      if (prevFogDocId) deleteDoc(doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', prevFogDocId)).catch(() => {});
      if (activeScene.id === scene.id) {
        await writeVttState(nextActive, playersCanMove);
      }
      showToast(`Cena "${scene.name}" excluída.`, 'info');
    } catch (err) {
      console.error('Erro ao excluir cena:', err);
      showToast('Erro ao excluir cena.', 'error');
    }
  }, [activeCampaign, user, isGM, boardScenes, activeScene.id, gmLabel, playersCanMove, writeVttState, showToast]);

  // Atualiza Névoa de Guerra (Create-Only no Firestore — jogadores também podem revelar ao mover o próprio token)
  const handleUpdateSceneFog = useCallback(async (fogPatch, targetSceneId = null) => {
    if (!activeCampaign || !user || !db) return false;
    const scId = targetSceneId || activeScene.id;
    const baseScene = boardScenes.find((s) => s.id === scId) || activeScene;
    const now = Date.now();
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const prevFogDocId = latestSceneFogDocIdsRef.current[scId];
    const fogDocId = `__scfog_${now}-${Math.floor(Math.random() * 9999)}`;

    const nextFog = {
      fogEnabled: fogPatch.fogEnabled !== undefined ? Boolean(fogPatch.fogEnabled) : Boolean(baseScene.fogEnabled),
      fogPersist: fogPatch.fogPersist !== undefined ? Boolean(fogPatch.fogPersist) : (baseScene.fogPersist !== undefined ? Boolean(baseScene.fogPersist) : true),
      visionRadius: fogPatch.visionRadius !== undefined ? Number(fogPatch.visionRadius) : Number(baseScene.visionRadius ?? 4),
      revealedCells: Array.isArray(fogPatch.revealedCells) ? fogPatch.revealedCells : (baseScene.revealedCells || [])
    };

    setBoardScenes((prev) =>
      prev.map((sc) => (sc.id === scId ? { ...sc, ...nextFog, updatedAt: now } : sc))
    );

    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', fogDocId),
        sanitizeForFirestore({
          id: fogDocId,
          type: 'board_scene_fog',
          sceneId: scId,
          title: `Névoa: ${baseScene.name}`,
          detail: 'Estado da névoa de guerra',
          time,
          createdAt: now,
          updatedAt: now,
          userId: user.uid,
          actorName: currentActorName,
          ...nextFog
        })
      );
      latestSceneFogDocIdsRef.current[scId] = fogDocId;
      if (prevFogDocId && prevFogDocId !== fogDocId) {
        deleteDoc(doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', prevFogDocId)).catch(() => {});
      }
      return true;
    } catch (err) {
      console.error('Erro ao atualizar névoa:', err);
      return false;
    }
  }, [activeCampaign, user, activeScene, boardScenes, currentActorName]);

  // Rolagem direta de Ataque / Dano de uma criatura do Bestiário no Tabuleiro
  const handleRollBestiaryAction = useCallback((monsterName, atk, kind = 'hit') => {
    if (kind === 'hit') {
      const parsed = parseBestiaryRollFormula(atk.rollFormula || '1d20+2');
      const mode = rollMode;
      const count = mode === 'abs' ? 3 : (mode === 'adv' || mode === 'dis') ? 2 : parsed.count;
      const rolls = Array.from({ length: count }, () => rollDie(parsed.sides));
      const chosen = count > 1 && parsed.sides === 20
        ? (mode === 'dis' ? Math.min(...rolls) : Math.max(...rolls))
        : rolls.reduce((a, b) => a + b, 0);
      const total = chosen + parsed.bonus;
      const isCrit = parsed.sides === 20 && chosen === 20;
      const isFail = parsed.sides === 20 && chosen === 1;
      const modeLabel = mode === 'adv' ? 'Vantagem' : mode === 'dis' ? 'Desvantagem' : mode === 'abs' ? 'Sobrecarga' : 'Acerto';
      addLog({
        type: isCrit ? 'crit' : isFail ? 'fail' : 'roll',
        title: `${monsterName}: ${atk.name} (Acerto)`,
        total,
        detail: `${modeLabel} (${atk.rollFormula}): [${rolls.join(', ')}] ${parsed.bonus >= 0 ? `+ ${parsed.bonus}` : `- ${Math.abs(parsed.bonus)}`}`,
        dice3d: { sides: parsed.sides, rolls, chosen, bonus: parsed.bonus, mode: count > 1 ? mode : 'quick' }
      });
    } else {
      const parsed = parseBestiaryRollFormula(atk.damageFormula || '1d6');
      addLog({
        type: 'damage',
        title: `${monsterName}: ${atk.name} (Dano)`,
        total: parsed.total,
        detail: `${atk.damageFormula} → [${parsed.rolls.join(', ')}]${parsed.bonus ? ` ${parsed.bonus > 0 ? '+' : ''}${parsed.bonus}` : ''} • ${atk.action || 'Padrão'}`,
        dice3d: { sides: parsed.sides, rolls: parsed.rolls, chosen: parsed.total, bonus: parsed.bonus, mode: 'damage' }
      });
    }
    if (window.innerWidth < 1024) setMobileRollerOpen(true);
  }, [rollMode, addLog]);

  const handleUpsertBoardToken = useCallback(async (tokenObj) => {
    if (!activeCampaign || !user || !db) return;
    const now = Date.now();
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const logicalId = tokenObj.tokenId || tokenObj.id || `tk-${now}-${Math.floor(Math.random() * 9999)}`;
    const prevDocId = tokenObj._docId || boardTokensRef.current.find((t) => (t.tokenId || t.id) === logicalId)?._docId || null;
    const evDocId = `__tkev_${now}-${Math.floor(Math.random() * 9999)}`;

    const cleanToken = { ...tokenObj };
    delete cleanToken._docId;
    delete cleanToken._ts;

    const fullToken = {
      ...cleanToken,
      id: logicalId,
      tokenId: logicalId,
      sceneId: cleanToken.sceneId || activeSceneIdRef.current || DEFAULT_SCENE_ID,
      type: 'board_token',
      title: cleanToken.name || 'Token',
      detail: 'Token no tabuleiro',
      time,
      userId: user.uid,
      actorName: currentActorName,
      ownerId: cleanToken.ownerId || user.uid,
      ownerName: cleanToken.ownerName || user.displayName || user.email?.split('@')[0] || 'Domador',
      deleted: false,
      createdAt: cleanToken.createdAt || now,
      updatedAt: now
    };

    const localToken = { ...fullToken, _docId: evDocId, _ts: now };
    setBoardTokens((prev) => {
      const exists = prev.some((t) => (t.tokenId || t.id) === logicalId);
      return exists ? prev.map((t) => ((t.tokenId || t.id) === logicalId ? localToken : t)) : [...prev, localToken];
    });

    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', evDocId),
        sanitizeForFirestore({ ...fullToken, id: evDocId })
      );
      if (prevDocId && prevDocId !== evDocId) {
        deleteDoc(doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', prevDocId)).catch(() => {});
      }
    } catch (err) {
      console.error('Erro ao salvar token:', err);
      showToast(`Não foi possível sincronizar o token (${err?.code || 'erro'}).`, 'error');
    }
  }, [activeCampaign, user, currentActorName, showToast]);

  const handleDeleteBoardToken = useCallback(async (token) => {
    if (!activeCampaign || !user || !db || !token) return;
    const logicalId = token.tokenId || token.id;
    if (!logicalId) return;
    if (!isGM && token.ownerId !== user.uid) {
      showToast('Você só pode remover os seus próprios tokens.', 'error');
      return;
    }
    const prevDocId = token._docId || null;
    const now = Date.now();
    const time = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const evDocId = `__tkev_${now}-${Math.floor(Math.random() * 9999)}`;

    setBoardTokens((prev) => prev.filter((t) => (t.tokenId || t.id) !== logicalId));
    try {
      await setDoc(
        doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', evDocId),
        sanitizeForFirestore({
          id: evDocId,
          tokenId: logicalId,
          type: 'board_token',
          title: token.name || 'Token',
          detail: 'Token removido',
          time,
          userId: user.uid,
          actorName: currentActorName,
          ownerId: token.ownerId || user.uid,
          deleted: true,
          createdAt: token.createdAt || now,
          updatedAt: now
        })
      );
      if (prevDocId && prevDocId !== evDocId) {
        deleteDoc(doc(db, 'artifacts', appId, 'campaigns', activeCampaign.id, 'rolls', prevDocId)).catch(() => {});
      }
      showToast(`Token "${token.name}" removido do tabuleiro.`, 'info');
    } catch (err) {
      console.error('Erro ao remover token:', err);
      showToast('Erro ao remover token.', 'error');
    }
  }, [activeCampaign, user, isGM, currentActorName, showToast]);

  const handleOpenQuickSheetFromBoard = useCallback(() => {
    if (!activeCampaignSheetId && campaignSheets.length > 0) {
      setActiveCampaignSheetId(campaignSheets[0].id);
    }
    setBoardSheetDrawerOpen((prev) => !prev);
  }, [activeCampaignSheetId, campaignSheets]);

  const handleLogout = useCallback(async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      setAccountModalOpen(false);
      setActiveCampaignId(null);
      setCampaignView('dashboard');
      setGuestMode(false);
      showToast('Você saiu da sua conta.', 'info');
    } catch {
      showToast('Erro ao sair da conta.', 'error');
    }
  }, [showToast]);

  // ============================================================================
  // CÁLCULOS AUTOMÁTICOS (DOMADOR & DIGIMON)
  // ============================================================================
  const tamer = currentSheet.tamer;
  const digimon = currentSheet.digimons[activeDigimonIdx] || currentSheet.digimons[0];
  const prof = getProficiency(tamer.level);

  const selectedArchetypeObj = useMemo(() => {
    const list = catalogs.arquetipos.items;
    return list.find((a) => normalizeText(a.name) === normalizeText(tamer.archetype)) || list[0];
  }, [catalogs.arquetipos.items, tamer.archetype]);

  const tamerStats = useMemo(() => computeTamerCalc(tamer), [tamer]);

  const digiStats = useMemo(
    () => computeDigimonCalc(digimon, tamer),
    [digimon, tamer]
  );

  const inventoryStats = useMemo(() => {
    const usedSpace = (currentSheet.inventory.items || []).reduce(
      (acc, it) => acc + (Number(it.qty) || 0) * (Number(it.space) || 0), 0
    );
    return { usedSpace, maxSpace: 10 };
  }, [currentSheet.inventory.items]);

  // ============================================================================
  // AÇÕES DE ROLAGEM E COMBATE
  // ============================================================================
  const rollD20 = (label, bonus = 0, customMode = null) => {
    const mode = customMode || rollMode;
    const count = mode === 'abs' ? 3 : mode === 'adv' || mode === 'dis' ? 2 : 1;
    const rolls = Array.from({ length: count }, () => rollDie(20));
    const chosen = mode === 'dis' ? Math.min(...rolls) : Math.max(...rolls);
    const rawTotal = chosen + bonus;
    const total = Math.max(1, rawTotal);
    const isCrit = chosen === 20;
    const isFail = chosen === 1;
    const modeLabel = mode === 'adv' ? 'Vantagem 2d20' : mode === 'dis' ? 'Desvantagem 2d20' : mode === 'abs' ? 'Sobrecarga 3d20' : 'Normal';

    addLog({
      type: isCrit ? 'crit' : isFail ? 'fail' : 'roll',
      title: label,
      total,
      detail: `${modeLabel}: [${rolls.join(', ')}] → ${chosen} ${bonus >= 0 ? `+ ${bonus}` : `- ${Math.abs(bonus)}`}${rawTotal < 1 ? ' (Mínimo 1)' : ''}`,
      dice3d: { sides: 20, rolls, chosen, bonus, mode }
    });
    if (window.innerWidth < 1024) setMobileRollerOpen(true);
  };

  const handleRollQuickDie = useCallback((sides) => {
    const mode = rollMode;
    const count = mode === 'abs' ? 3 : (mode === 'adv' || mode === 'dis') ? 2 : 1;
    const rolls = Array.from({ length: count }, () => rollDie(sides));
    const chosen = mode === 'dis' ? Math.min(...rolls) : Math.max(...rolls);
    const isCrit = sides === 20 && chosen === 20;
    const isFail = sides === 20 && chosen === 1;
    const modeText =
      mode === 'adv' ? 'Vantagem' :
      mode === 'dis' ? 'Desvantagem' :
      mode === 'abs' ? 'Sobrecarga' : '';

    addLog({
      type: isCrit ? 'crit' : isFail ? 'fail' : 'roll',
      title: count > 1 ? `${count}d${sides} (${modeText})` : `1d${sides}`,
      total: chosen,
      detail: count > 1 ? `${modeText} ${count}d${sides}: [${rolls.join(', ')}] → ${chosen}` : `Resultado: [${chosen}]`,
      dice3d: { sides, rolls, chosen, bonus: 0, mode: count > 1 ? mode : 'quick' }
    });
  }, [addLog, rollMode]);

  const handleRollAttackHit = (atk) => {
    const attrVal = digiStats.eff[atk.attr] || 0;
    rollD20(`Acerto: ${atk.name}`, attrVal + prof);
  };

  const handleRollAttackDamage = (atk) => {
    const atkElem = atk.element || digiStats.activeForm.element || 'Neutro';
    const hasTargetSet = Boolean(targetType || targetElement || targetElement2);
    const suggested = hasTargetSet
      ? calculateAdvantage(digiStats.activeForm.type, atkElem, targetType, targetElement, targetElement2).total
      : 0;
    setDamageRollModal({
      atk,
      selectedMod: Math.max(-2, Math.min(2, suggested))
    });
  };

  const executeRollAttackDamage = (atk, selectedMod = 0) => {
    const cost = Number(atk.pvin) || 0;
    if (cost > 0 && tamer.pvinCurrent < cost) {
      showToast(`PVin insuficiente! Custo: ${cost} PVin.`, 'error');
      return;
    }
    if (cost > 0) {
      updateSheet((s) => ({ ...s, tamer: { ...s.tamer, pvinCurrent: Math.max(0, s.tamer.pvinCurrent - cost) } }));
    }

    const atkElem = atk.element || digiStats.activeForm.element || 'Neutro';
    const mod = Math.max(-2, Math.min(2, Number(selectedMod) || 0));
    const modOpt = DAMAGE_ADV_OPTIONS.find((o) => o.mod === mod) || DAMAGE_ADV_OPTIONS[2];
    const ruinBonus = digimon.mode === 'burst' && digimon.burst.ruinMode ? 2 : 0;
    const attrBonus = Number(digiStats.eff[atk.attr]) || 0;
    const hasDice = /\d+d\d+/i.test(String(atk.dice || ''));

    if (!hasDice) {
      addLog({
        type: 'power',
        title: `Habilidade: ${atk.name} (${atkElem})`,
        detail: `${atk.desc || 'Habilidade de efeito (sem rolagem de dano).'}${cost > 0 ? ` | -${cost} PVin` : ''}`
      });
      setDamageRollModal(null);
      if (window.innerWidth < 1024) setMobileRollerOpen(true);
      return;
    }

    const res = parseAndRollDice(atk.dice, mod + ruinBonus, attrBonus);

    if (res.isMinDamage) {
      addLog({
        type: 'damage',
        title: `Dano (Raspão): ${atk.name} (${atkElem})`,
        total: res.total,
        detail: `0 dados rolados (Regra do Dano Mínimo) → Bônus ${formatMod(attrBonus)} = ${res.total} fixo | ${modOpt.label} (${modOpt.short})${ruinBonus ? ' | Modo Ruína: +2d' : ''}${cost > 0 ? ` | -${cost} PVin` : ''}`
      });
    } else {
      addLog({
        type: 'damage',
        title: `Dano: ${atk.name} (${atkElem})`,
        total: res.total,
        detail: `${res.formula} → [${res.rolls.join(', ')}] ${attrBonus >= 0 ? `+ ${attrBonus}` : `- ${Math.abs(attrBonus)}`}${mod !== 0 ? ` | ${modOpt.label} (${modOpt.short})` : ' | Neutro'}${ruinBonus ? ' | Modo Ruína: +2d' : ''}${cost > 0 ? ` | -${cost} PVin` : ''}`,
        dice3d: { sides: res.sides || 6, rolls: res.rolls, bonus: attrBonus, mode: 'damage' }
      });
    }

    setDamageRollModal(null);
    if (window.innerWidth < 1024) setMobileRollerOpen(true);
  };

  const handleEvolveNormal = (stageId) => {
    const st = NORMAL_STAGES.find((x) => x.id === stageId);
    if (!st) return;
    const cost = autoEvoCost ? st.cost : 0;
    if (cost > 0 && tamer.pvinCurrent < cost) {
      showToast(`PVin insuficiente! Precisa de ${cost} PVin.`, 'error');
      return;
    }
    updateSheet((s) => {
      const d = [...s.digimons];
      const cur = d[activeDigimonIdx];
      const oldCalc = computeDigimonCalc(cur, s.tamer);
      const newCalc = computeDigimonCalc(cur, s.tamer, 'normal', stageId);
      const oldMax = Math.max(1, oldCalc.hpMax);
      const newMax = Math.max(1, newCalc.hpMax);
      const safeCurHp = Number.isFinite(Number(cur.hpCurrent)) ? Number(cur.hpCurrent) : oldMax;
      const wasFullHp = safeCurHp >= oldMax;

      let nextHp = safeCurHp;
      let nextHpBeforeBebe = cur.hpBeforeBebe;

      if (stageId === 'bebe2') {
        if (cur.stage !== 'bebe2' || cur.mode !== 'normal') nextHpBeforeBebe = safeCurHp;
        nextHp = wasFullHp ? newMax : Math.min(newMax, safeCurHp);
      } else if (cur.mode === 'normal' && cur.stage === 'bebe2') {
        if (wasFullHp) {
          nextHp = newMax;
        } else if (Number.isFinite(Number(cur.hpBeforeBebe))) {
          nextHp = Math.min(newMax, Number(cur.hpBeforeBebe) + (autoEvoCost ? st.healOnEvo : 0));
        } else {
          nextHp = Math.min(newMax, safeCurHp + (autoEvoCost ? st.healOnEvo : 0));
        }
        nextHpBeforeBebe = null;
      } else {
        nextHp = wasFullHp && !autoEvoCost
          ? newMax
          : Math.min(newMax, safeCurHp + (autoEvoCost ? st.healOnEvo : 0));
      }

      d[activeDigimonIdx] = {
        ...cur,
        mode: 'normal',
        stage: stageId,
        hpCurrent: Math.max(0, nextHp),
        hpBeforeBebe: nextHpBeforeBebe
      };
      return {
        ...s,
        tamer: { ...s.tamer, pvinCurrent: Math.max(0, s.tamer.pvinCurrent - cost) },
        digimons: d
      };
    });
    const formName = digimon.forms[stageId]?.name || st.short;
    addLog({
      type: 'evo',
      title: `DIGIEVOLUÇÃO: ${formName}!`,
      detail: `${st.short}${cost > 0 ? ` | -${cost} PVin` : ''}${autoEvoCost && st.healOnEvo ? ` | Cura de Batalha +${st.healOnEvo} PV` : ''}`
    });
    showToast(`Forma alterada para ${formName}!`, 'success');
  };

  const handleActivateSpecialMode = (mode) => {
    const costs = { armor: 3, jogress: 5, burst: 8 };
    const cost = autoEvoCost ? costs[mode] : 0;
    if (cost > 0 && tamer.pvinCurrent < cost) {
      showToast(`PVin insuficiente! Precisa de ${cost} PVin.`, 'error');
      return;
    }
    updateSheet((s) => {
      const d = [...s.digimons];
      const cur = d[activeDigimonIdx];
      const oldCalc = computeDigimonCalc(cur, s.tamer);
      const newCalc = computeDigimonCalc(cur, s.tamer, mode, cur.stage);
      const safeCurHp = Number.isFinite(Number(cur.hpCurrent)) ? Number(cur.hpCurrent) : oldCalc.hpMax;
      const wasFull = safeCurHp >= oldCalc.hpMax;

      let nextHp = wasFull ? newCalc.hpMax : Math.min(newCalc.hpMax, safeCurHp);
      let nextTemp = Number(cur.hpTemp) || 0;
      let nextCond = cur.conditions;
      if (mode === 'armor') nextTemp = Math.max(nextTemp, Number(cur.armor?.pvt) || 40);
      if (mode === 'burst') {
        nextTemp = Math.max(nextTemp, Number(cur.burst?.pvt) || 100);
        nextCond = [];
      }
      d[activeDigimonIdx] = {
        ...cur,
        mode,
        hpCurrent: Math.max(0, nextHp),
        hpTemp: nextTemp,
        conditions: nextCond,
        burst: mode === 'burst' ? { ...cur.burst, turnsLeft: 3 } : cur.burst
      };
      return {
        ...s,
        tamer: { ...s.tamer, pvinCurrent: Math.max(0, s.tamer.pvinCurrent - cost) },
        digimons: d
      };
    });
    const label = mode === 'armor' ? `Armor: ${digimon.armor.name}` : mode === 'jogress' ? `Jogress: ${digimon.jogress.name}` : `Burst Mode: ${digimon.burst.name}`;
    addLog({
      type: 'evo',
      title: `TRANSFORMAÇÃO ESPECIAL: ${label}!`,
      detail: `${cost > 0 ? `-${cost} PVin` : 'Custo livre'}${mode === 'armor' ? ` | +${digimon.armor.pvt} PVT` : ''}${mode === 'burst' ? ` | +${digimon.burst.pvt} PVT & Condições Limpas` : ''}`
    });
    showToast(`${label} ativado!`, 'success');
  };

  // Aplica dano ou cura no Digimon respeitando a Regra Crítica de PVT (absorve dano primeiro; Armor quebra em 0 PVT)
  const handleDigimonHpDelta = (delta) => {
    let armorBroke = false;
    updateSheet((s) => {
      const d = [...s.digimons];
      const cur = d[activeDigimonIdx];
      const curCalc = computeDigimonCalc(cur, s.tamer);
      const maxHp = Math.max(1, curCalc.hpMax);
      let nextHp = Number.isFinite(Number(cur.hpCurrent)) ? Number(cur.hpCurrent) : maxHp;
      let nextTemp = Math.max(0, Number(cur.hpTemp) || 0);
      let nextMode = cur.mode;
      let nextStage = cur.stage;

      if (delta < 0) {
        let dmg = Math.abs(delta);
        const hadTemp = nextTemp > 0;
        if (nextTemp > 0) {
          const absorbed = Math.min(nextTemp, dmg);
          nextTemp -= absorbed;
          dmg -= absorbed;
        }
        if (dmg > 0) {
          nextHp = Math.max(0, nextHp - dmg);
        }
        // Regra oficial Armor: quando PVT chega a 0 por dano, a armadura quebra e regride para Rookie
        if (cur.mode === 'armor' && hadTemp && nextTemp === 0) {
          nextMode = 'normal';
          nextStage = 'novato';
          armorBroke = true;
        }
      } else {
        nextHp = Math.min(maxHp, nextHp + delta);
      }

      d[activeDigimonIdx] = {
        ...cur,
        mode: nextMode,
        stage: nextStage,
        hpCurrent: Math.max(0, nextHp),
        hpTemp: nextTemp
      };
      return { ...s, digimons: d };
    });

    if (armorBroke) {
      addLog({
        type: 'fail',
        title: `Armadura Quebrada: ${digimon.armor?.name || 'Armor'}`,
        detail: 'PVT chegou a 0! A Evolução Armor se desfez e o parceiro regrediu para Novato (Rookie).'
      });
      showToast('PVT zerou! A Evolução Armor quebrou e o Digimon regrediu para Novato.', 'error');
    }
  };

  const handleShortRest = () => {
    updateSheet((s) => {
      const tc = computeTamerCalc(s.tamer);
      return {
        ...s,
        tamer: {
          ...s.tamer,
          hpCurrent: Math.min(tc.hpMax, (Number(s.tamer.hpCurrent) || 0) + Math.ceil(tc.hpMax * 0.5)),
          pvinCurrent: Math.min(tc.pvinMax, (Number(s.tamer.pvinCurrent) || 0) + Math.ceil(tc.pvinMax * 0.5))
        },
        digimons: s.digimons.map((d, i) => {
          if (i !== activeDigimonIdx) return d;
          const dc = computeDigimonCalc(d, s.tamer);
          return { ...d, hpCurrent: Math.min(dc.hpMax, (Number(d.hpCurrent) || 0) + Math.ceil(dc.hpMax * 0.5)) };
        })
      };
    });
    addLog({ type: 'info', title: 'Descanso Curto', detail: 'Recuperou 50% PV e 50% PVin.' });
    showToast('Descanso Curto aplicado!', 'success');
  };

  const handleLongRest = () => {
    updateSheet((s) => {
      const tc = computeTamerCalc(s.tamer);
      return {
        ...s,
        tamer: { ...s.tamer, hpCurrent: tc.hpMax, hpTemp: 0, pvinCurrent: tc.pvinMax, conditions: [] },
        digimons: s.digimons.map((d) => {
          const dc = computeDigimonCalc(d, s.tamer, 'normal', 'novato');
          return { ...d, mode: 'normal', stage: 'novato', hpCurrent: dc.hpRookie, hpTemp: 0, hpBeforeBebe: null, conditions: [] };
        })
      };
    });
    addLog({ type: 'info', title: 'Descanso Longo', detail: 'PV/PVin ao máximo, condições limpas e Digimons regredidos para Novato.' });
    showToast('Descanso Longo completo!', 'success');
  };

  // ============================================================================
  // APLICAÇÃO DE SELEÇÃO DO CATÁLOGO AO VIVO
  // ============================================================================
  const handleSelectFromCatalog = (item, extraAction = null, qtyOverride = 1) => {
    const type = catalogPicker?.type;
    if (!type) return;

    if (type === 'digimons') {
      const elems = splitDualElements(item.element, item.element2);
      updateSheet((s) => {
        const d = [...s.digimons];
        const cur = d[activeDigimonIdx];
        const forms = { ...cur.forms };
        forms[cur.stage] = {
          name: item.name,
          type: item.type,
          element: elems.element,
          element2: elems.element2,
          photo: item.photo || '',
          attacks: item.attacks.map((a) => ({ ...a, id: 'atk-' + Date.now() + Math.random() }))
        };
        d[activeDigimonIdx] = { ...cur, mode: 'normal', forms };
        return { ...s, digimons: d };
      });
      showToast(`${item.name} preenchido automaticamente!`, 'success');
    } else if (type === 'armor') {
      const elems = splitDualElements(item.element, item.element2);
      updateSheet((s) => {
        const d = [...s.digimons];
        d[activeDigimonIdx] = { ...d[activeDigimonIdx], mode: 'armor', armor: { ...item, element: elems.element, element2: elems.element2 } };
        return { ...s, digimons: d };
      });
      showToast(`Forma Armor ${item.name} carregada!`, 'success');
    } else if (type === 'jogress') {
      const elems = splitDualElements(item.element, item.element2);
      updateSheet((s) => {
        const d = [...s.digimons];
        d[activeDigimonIdx] = { ...d[activeDigimonIdx], mode: 'jogress', jogress: { ...item, element: elems.element, element2: elems.element2 } };
        return { ...s, digimons: d };
      });
      showToast(`Forma Jogress ${item.name} carregada!`, 'success');
    } else if (type === 'burst') {
      const elems = splitDualElements(item.element, item.element2);
      updateSheet((s) => {
        const d = [...s.digimons];
        d[activeDigimonIdx] = {
          ...d[activeDigimonIdx],
          mode: 'burst',
          burst: { ...item, element: elems.element, element2: elems.element2, turnsLeft: 3, ruinMode: false }
        };
        return { ...s, digimons: d };
      });
      showToast(`Burst Mode ${item.name} carregado!`, 'success');
    } else if (type === 'poderes') {
      updateSheet((s) => ({
        ...s, tamer: { ...s.tamer, powers: [...s.tamer.powers, { ...item, id: 'pw-' + Date.now() }] }
      }));
      showToast(`Poder "${item.name}" adicionado!`, 'success');
    } else if (type === 'passivas') {
      updateSheet((s) => {
        const d = [...s.digimons];
        d[activeDigimonIdx] = {
          ...d[activeDigimonIdx],
          passives: [...(d[activeDigimonIdx].passives || []), { id: 'ps-' + Date.now(), name: item.name, desc: item.desc }]
        };
        return { ...s, digimons: d };
      });
      showToast(`Passiva "${item.name}" adicionada!`, 'success');
    } else if (type === 'itens') {
      const qty = Math.max(1, Math.floor(Number(qtyOverride) || 1));
      const unitPrice = Number(item.price) || 0;
      const totalPrice = unitPrice * qty;
      const incomingItem = {
        name: item.name,
        qty,
        space: Number(item.space) || 0,
        category: item.category || 'Consumível',
        desc: item.desc || ''
      };
      if (extraAction === 'buy') {
        if ((Number(currentSheet.inventory.bits) || 0) < totalPrice) {
          showToast(`Bits insuficientes! Precisa de ${totalPrice.toLocaleString('pt-BR')} B$ (${qty}x ${unitPrice} B$).`, 'error');
          return;
        }
        updateSheet((s) => ({
          ...s,
          inventory: {
            ...s.inventory,
            bits: Math.max(0, (Number(s.inventory.bits) || 0) - totalPrice),
            items: addOrStackInventoryItem(s.inventory.items, incomingItem)
          }
        }));
        setCatalogQtyMap((prev) => ({ ...prev, [item.id]: 1 }));
        showToast(`Comprou ${qty}x ${item.name} por ${totalPrice.toLocaleString('pt-BR')} B$!`, 'success');
      } else {
        updateSheet((s) => ({
          ...s,
          inventory: {
            ...s.inventory,
            items: addOrStackInventoryItem(s.inventory.items, incomingItem)
          }
        }));
        setCatalogQtyMap((prev) => ({ ...prev, [item.id]: 1 }));
        showToast(`${qty}x ${item.name} adicionado à mochila!`, 'success');
      }
      return;
    }

    setCatalogPicker(null);
  };

  // ============================================================================
  // EXPORTAR / IMPORTAR JSON
  // ============================================================================
  const handleExportJSON = () => {
    const blob = new Blob([JSON.stringify(currentSheet, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `digimon-rpg-s-${(tamer.name || 'ficha').toLowerCase().replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Ficha exportada em JSON!', 'success');
  };

  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed.tamer || !parsed.digimons) throw new Error('Formato inválido');
        const imported = { ...parsed, id: 'sheet-' + Date.now(), updatedAt: Date.now() };
        addNewSheet(imported);
        showToast(`Ficha "${imported.tamer.name}" importada!`, 'success');
      } catch {
        showToast('Arquivo JSON inválido.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const liveCatalogCount = Object.values(catalogs).filter((c) => c.live).length;
  const advPreview = calculateAdvantage(digiStats.activeForm.type, digiStats.activeForm.element, targetType, targetElement, targetElement2);

  // ============================================================================
  // TELAS DE CARREGAMENTO E LOGIN INICIAL
  // ============================================================================
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col items-center justify-center p-6">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-500 to-orange-500 p-[2px] shadow-xl shadow-cyan-500/20 mb-4">
          <div className="w-full h-full bg-[#070b14] rounded-[14px] flex items-center justify-center">
            <Cpu className="w-7 h-7 text-cyan-400 animate-pulse" />
          </div>
        </div>
        <h1 className="text-lg font-extrabold tracking-wide bg-gradient-to-r from-cyan-400 to-orange-400 bg-clip-text text-transparent">
          DIGIMON RPG S
        </h1>
        <p className="text-xs text-slate-400 mt-1">Conectando ao Digivice na Nuvem...</p>
      </div>
    );
  }

  if (!user && !guestMode) {
    return (
      <AuthScreen
        onContinueLocal={() => {
          setGuestMode(true);
          showToast('Modo Local ativo. Faça login quando quiser salvar na nuvem.', 'info');
        }}
        onAuthSuccess={(msg) => showToast(msg, 'success')}
      />
    );
  }

  // ============================================================================
  // RENDER
  // ============================================================================
  return (
    <div className={`${isVttMode ? 'h-screen overflow-hidden' : 'min-h-screen'} bg-[#070b14] text-slate-100 font-sans selection:bg-cyan-500/30 flex flex-col`}>
      {/* OVERLAY DE ANIMAÇÃO DE DADOS 3D */}
      {activeDiceAnim && (
        <Dice3DOverlay
          roll={activeDiceAnim}
          onClose={() => setActiveDiceAnim(null)}
        />
      )}

      {/* TOAST */}
      {toast && (
        <div className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[75] px-4 py-2.5 rounded-xl border shadow-2xl backdrop-blur-md text-sm font-medium flex items-center gap-2 ${
          toast.type === 'error' ? 'bg-rose-950/95 border-rose-500/50 text-rose-200' :
          toast.type === 'success' ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-200' :
          'bg-slate-900/95 border-cyan-500/50 text-cyan-200'
        }`}>
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>{toast.msg}</span>
        </div>
      )}

      {/* HEADER (oculto no Modo Tabuleiro Tela Cheia para 100% de visão do mapa) */}
      {!isVttMode && (
      <header className="sticky top-0 z-30 bg-[#070b14]/90 backdrop-blur-xl border-b border-cyan-500/20 px-3 sm:px-6 py-2.5">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-orange-500 p-[1px] shadow-lg shadow-cyan-500/20">
              <div className="w-full h-full bg-[#070b14] rounded-[11px] flex items-center justify-center">
                <Cpu className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 via-sky-300 to-orange-400 bg-clip-text text-transparent">
                  DIGIMON RPG S
                </h1>
                <span className="hidden md:inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full border border-slate-700 bg-slate-900 text-slate-300">
                  {syncStatus === 'saved' && <><Cloud className="w-3 h-3 text-emerald-400" /> Nuvem</>}
                  {syncStatus === 'saving' && <><RefreshCw className="w-3 h-3 text-cyan-400 animate-spin" /> Salvando</>}
                  {syncStatus === 'local' && <><CloudOff className="w-3 h-3 text-amber-400" /> Local</>}
                  {syncStatus === 'error' && <><AlertTriangle className="w-3 h-3 text-rose-400" /> Erro Nuvem</>}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 truncate max-w-[180px] sm:max-w-xs">
                {tamer.name} • Nv {tamer.level} • {digiStats.activeForm.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            {/* Botão Central de Sincronização */}
            <button
              onClick={() => setSyncModalOpen(true)}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center gap-1.5 transition"
            >
              <Database className={`w-3.5 h-3.5 ${isSyncingSheets ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Planilhas</span>
              <span className="bg-emerald-500/20 px-1.5 rounded text-[10px]">{liveCatalogCount}/9</span>
            </button>

            <button
              onClick={() => setSheetsModalOpen(true)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-cyan-500/30 text-cyan-300 text-xs font-semibold flex items-center gap-1.5"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Fichas</span>
              <span className="bg-cyan-500/20 px-1.5 rounded text-[10px]">{sheets.length}</span>
            </button>

            <button
              onClick={() => setCampaignsModalOpen(true)}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition ${
                activeCampaign
                  ? 'bg-purple-600/30 border-purple-400 text-purple-200 shadow shadow-purple-500/20'
                  : 'bg-slate-900 hover:bg-slate-800 border-purple-500/30 text-purple-300'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{activeCampaign ? activeCampaign.name : 'Mesas'}</span>
              {!activeCampaign && <span className="bg-purple-500/20 px-1.5 rounded text-[10px]">{campaigns.length}</span>}
            </button>

            <button onClick={handleShortRest} disabled={isReadOnly} title="Descanso Curto" className="p-1.5 sm:px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-1">
              <Sun className="w-3.5 h-3.5" /><span className="hidden md:inline">Curto</span>
            </button>
            <button onClick={handleLongRest} disabled={isReadOnly} title="Descanso Longo" className="p-1.5 sm:px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-40 border border-indigo-500/30 text-indigo-300 text-xs flex items-center gap-1">
              <Moon className="w-3.5 h-3.5" /><span className="hidden md:inline">Longo</span>
            </button>

            <button onClick={handleExportJSON} title="Exportar JSON" className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300">
              <Download className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => fileInputRef.current?.click()} title="Importar JSON" className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300">
              <Upload className="w-3.5 h-3.5" />
            </button>
            <input ref={fileInputRef} type="file" accept=".json" onChange={handleImportJSON} className="hidden" />

            {user ? (
              <button
                onClick={() => setAccountModalOpen(true)}
                title="Conta & Sincronização"
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 max-w-[160px]"
              >
                {user.photoURL ? (
                  <img src={user.photoURL} alt="Perfil" className="w-4 h-4 rounded-full object-cover shrink-0" />
                ) : (
                  <User className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                )}
                <span className="truncate hidden sm:inline">{user.displayName || user.email?.split('@')[0] || 'Conta'}</span>
              </button>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-orange-500 hover:from-cyan-500 hover:to-orange-400 text-white text-xs font-bold flex items-center gap-1.5 shadow"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Entrar</span>
              </button>
            )}

            <button
              onClick={() => setMobileRollerOpen(true)}
              className="lg:hidden px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-cyan-600 to-blue-600 text-white text-xs font-bold flex items-center gap-1"
            >
              <Dices className="w-4 h-4" /> Dados
            </button>
          </div>
        </div>
      </header>
      )}

      {/* CORPO PRINCIPAL (NO MODO VTT OCUPA 100% DA TELA: MAPA GIGANTE + CHAT LATERAL) */}
      <div className={isVttMode ? 'flex-1 w-full h-full flex overflow-hidden min-h-0' : 'flex-1 max-w-[1600px] w-full mx-auto flex gap-5 px-3 sm:px-6 py-4'}>
        <main className={isVttMode ? 'flex-1 min-w-0 h-full relative flex flex-col overflow-hidden' : 'flex-1 min-w-0 space-y-4'}>
          {/* BARRA DE CONTEXTO DA MESA ATIVA (fora do modo VTT) */}
          {activeCampaign && !isVttMode && (
            <div
              className={`relative overflow-hidden rounded-2xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 ${
                isReadOnly
                  ? 'bg-amber-950/40 border-amber-500/50'
                  : 'bg-purple-950/35 border-purple-500/40'
              }`}
            >
              {isValidImageUrl(activeCampaign.bannerImage) && (
                <>
                  <img
                    src={activeCampaign.bannerImage}
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center opacity-35"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070b14]/92 via-[#070b14]/75 to-[#070b14]/88" />
                </>
              )}
              <div className="relative z-10 flex items-center gap-2.5 flex-wrap text-xs">
                <span className={`px-2 py-0.5 rounded-lg font-extrabold flex items-center gap-1 ${
                  isGM ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' : 'bg-purple-500/20 text-purple-200 border border-purple-500/40'
                }`}>
                  {isGM ? <><Crown className="w-3.5 h-3.5" /> MESTRE</> : <><Users className="w-3.5 h-3.5" /> JOGADOR</>}
                </span>
                <span className="font-bold text-white">{activeCampaign.name}</span>
                {isReadOnly && (
                  <span className="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-200 font-bold flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" /> Visualizando ficha de {activeCampaignSheet?.ownerName || 'Jogador'} (Somente Leitura)
                  </span>
                )}
              </div>
              <div className="relative z-10 flex items-center gap-2 flex-wrap">
                {campaignView !== 'dashboard' && (
                  <button
                    onClick={() => setCampaignView('dashboard')}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-purple-500/40 text-purple-200 text-xs font-bold flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Painel da Mesa
                  </button>
                )}
                <button
                  onClick={() => setCampaignView((prev) => (prev === 'board' ? (activeCampaignSheet ? 'sheet' : 'dashboard') : 'board'))}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition ${
                    campaignView === 'board'
                      ? 'bg-cyan-600 border-cyan-400 text-white shadow shadow-cyan-500/30'
                      : 'bg-cyan-950/60 hover:bg-cyan-900/60 border-cyan-500/40 text-cyan-200'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>{campaignView === 'board' ? 'Fechar Tabuleiro' : 'Tabuleiro Tático'}</span>
                  {boardTokens.length > 0 && (
                    <span className="bg-black/30 px-1.5 rounded text-[10px]">{boardTokens.length}</span>
                  )}
                </button>
                <button
                  onClick={() => handleCopyInviteCode(activeCampaign.inviteCode)}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-mono font-bold flex items-center gap-1"
                  title="Copiar código de convite"
                >
                  <Copy className="w-3 h-3" /> {activeCampaign.inviteCode}
                </button>
                <button
                  onClick={() => { setActiveCampaignId(null); setCampaignView('dashboard'); }}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold"
                >
                  Sair da Mesa
                </button>
              </div>
            </div>
          )}

          {/* MODO VTT TELA CHEIA: TABULEIRO OCUPA 100% DA ÁREA ESQUERDA/CENTRAL */}
          {isVttMode && (
            <TacticalBoard
              campaign={activeCampaign}
              user={user}
              isGM={isGM}
              boardConfig={boardConfig}
              scenes={boardScenes}
              activeScene={activeScene}
              allTokens={boardTokens}
              tokens={activeSceneTokens}
              campaignSheets={campaignSheets}
              personalSheets={sheets}
              digimonCatalog={catalogs.digimons.items}
              bestiary={bestiary}
              isSyncingBestiary={isSyncingBestiary}
              bestiaryLastSync={bestiaryLastSync}
              onSyncBestiary={() => syncBestiary(false)}
              onRollBestiaryAction={handleRollBestiaryAction}
              onUpdateConfig={handleUpdateBoardConfig}
              onUpdateFog={handleUpdateSceneFog}
              onCreateScene={handleCreateScene}
              onSelectScene={handleSelectScene}
              onRenameScene={handleRenameScene}
              onDeleteScene={handleDeleteScene}
              onUpsertToken={handleUpsertBoardToken}
              onDeleteToken={handleDeleteBoardToken}
              onExitBoard={() => { setBoardSheetDrawerOpen(false); setCampaignView('dashboard'); }}
              onCopyCode={() => handleCopyInviteCode(activeCampaign.inviteCode)}
              sheetDrawerOpen={boardSheetDrawerOpen}
              onToggleSheetDrawer={handleOpenQuickSheetFromBoard}
              chatOpen={boardChatOpen}
              onToggleChat={() => setBoardChatOpen((prev) => !prev)}
              onOpenMobileRoller={() => setMobileRollerOpen(true)}
              showToast={showToast}
            />
          )}

          {/* PAINEL DA MESA (DASHBOARD) */}
          {activeCampaign && campaignView === 'dashboard' && (
            <CampaignDashboard
              campaign={activeCampaign}
              isGM={isGM}
              campaignSheets={campaignSheets}
              personalSheets={sheets}
              tokenCount={activeSceneTokens.length}
              onOpenBoard={() => setCampaignView('board')}
              onCopyCode={handleCopyInviteCode}
              onOpenSheet={(sheet) => {
                setActiveCampaignSheetId(sheet.id);
                setCampaignView('sheet');
                setActiveTab('tamer');
              }}
              onCreateBlank={() => handleCreateCampaignSheet(null)}
              onImportPersonal={(sh) => handleCreateCampaignSheet(sh)}
              onDeleteSheet={handleDeleteCampaignSheet}
              onUpdateBanner={(bannerImg) => handleUpdateCampaignBanner(activeCampaign.id, bannerImg)}
              showToast={showToast}
            />
          )}

          {/* FICHA OFICIAL (RENDERIZAÇÃO NORMAL OU GAVETA RÁPIDA SOBRE O TABULEIRO) */}
          {(!activeCampaign || campaignView === 'sheet' || (isVttMode && boardSheetDrawerOpen)) && (
            <div className={isVttMode ? 'absolute inset-0 z-40 bg-[#070b14]/96 backdrop-blur-md flex flex-col overflow-hidden' : 'space-y-4'}>
              {isVttMode && (
                <div className="shrink-0 bg-slate-900/95 border-b border-cyan-500/30 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-black uppercase text-cyan-300 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-orange-400" /> Ficha Rápida
                    </span>
                    {campaignSheets.length > 0 && (
                      <div className="flex items-center gap-1 flex-wrap">
                        {campaignSheets.map((cs) => (
                          <button
                            key={cs.id}
                            type="button"
                            onClick={() => setActiveCampaignSheetId(cs.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                              activeCampaignSheetId === cs.id
                                ? 'bg-cyan-600 border-cyan-400 text-white'
                                : 'bg-slate-950 border-slate-700 text-slate-300 hover:text-white'
                            }`}
                          >
                            {cs.tamer?.name || 'Domador'}
                          </button>
                        ))}
                        {isGM && (
                          <button
                            type="button"
                            onClick={() => setActiveCampaignSheetId(null)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                              !activeCampaignSheetId
                                ? 'bg-amber-600 border-amber-400 text-white'
                                : 'bg-slate-950 border-slate-700 text-amber-300 hover:text-white'
                            }`}
                          >
                            Minha Ficha Local
                          </button>
                        )}
                      </div>
                    )}
                    {isReadOnly && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-amber-200 font-bold flex items-center gap-1">
                        <Eye className="w-3 h-3" /> Somente Leitura
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setBoardSheetDrawerOpen(false)}
                    className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                  >
                    <MapIcon className="w-3.5 h-3.5" /> Voltar ao Tabuleiro
                  </button>
                </div>
              )}
              <div className={isVttMode ? 'flex-1 overflow-y-auto p-3 sm:p-5 space-y-4' : 'space-y-4'}>
              {/* ABAS */}
              <nav className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-900/70 p-1.5 rounded-2xl border border-slate-800">
                {[
                  { id: 'tamer', label: 'Domador', icon: User },
                  { id: 'digimon', label: 'Digimon Parceiro', icon: Flame },
                  { id: 'inventory', label: 'Inventário & Loja', icon: Backpack },
                  { id: 'lore', label: 'Personagem & Sessões', icon: BookOpen }
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                        active
                          ? 'bg-gradient-to-r from-cyan-500/20 to-orange-500/20 text-cyan-300 border border-cyan-400/40'
                          : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-orange-400' : ''}`} />
                      <span className="truncate">{tab.label}</span>
                    </button>
                  );
                })}
              </nav>

          {/* ============================================================== */}
          {/* ABA 1: DOMADOR                                                 */}
          {/* ============================================================== */}
          {activeTab === 'tamer' && (
            <div className="space-y-4">
              {/* Cabeçalho + Retrato Clicável */}
              <section className="bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
                  {/* Retrato do Domador */}
                  <div className="flex flex-col items-center gap-1.5 shrink-0">
                    <div
                      onClick={() => tamerPhotoRef.current?.click()}
                      className="relative w-24 h-24 rounded-2xl bg-slate-950 border-2 border-cyan-500/40 hover:border-orange-400 overflow-hidden flex items-center justify-center cursor-pointer group transition"
                      title="Clique para enviar foto do Domador"
                    >
                      {tamer.photo ? (
                        <img src={tamer.photo} alt={tamer.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center text-slate-500">
                          <User className="w-8 h-8 mx-auto text-cyan-500/50" />
                          <span className="text-[10px] block mt-0.5">Foto</span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                        <Camera className="w-5 h-5 text-white" />
                      </div>
                    </div>
                    <input
                      ref={tamerPhotoRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          const dataUrl = await compressImageFile(f, 250);
                          updateSheet((s) => ({ ...s, tamer: { ...s.tamer, photo: dataUrl } }));
                          showToast('Retrato do Domador atualizado!', 'success');
                        } catch {
                          showToast('Erro ao processar imagem.', 'error');
                        }
                        e.target.value = '';
                      }}
                    />
                    <button
                      onClick={() => setShowTamerUrlBox(!showTamerUrlBox)}
                      className="text-[10px] text-cyan-400 hover:underline flex items-center gap-1"
                    >
                      <LinkIcon className="w-3 h-3" /> Usar URL
                    </button>
                  </div>

                  {/* Campos Principais */}
                  <div className="flex-1 w-full space-y-3">
                    {showTamerUrlBox && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Cole a URL da foto do Domador..."
                          value={tamerPhotoUrlInput}
                          onChange={(e) => setTamerPhotoUrlInput(e.target.value)}
                          className="flex-1 bg-slate-950 border border-cyan-500/40 rounded-lg px-2.5 py-1 text-xs outline-none"
                        />
                        <button
                          onClick={() => {
                            updateSheet((s) => ({ ...s, tamer: { ...s.tamer, photo: tamerPhotoUrlInput } }));
                            setShowTamerUrlBox(false);
                          }}
                          className="px-3 py-1 rounded-lg bg-cyan-600 text-white text-xs font-bold"
                        >
                          Aplicar
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[11px] uppercase text-slate-400 font-semibold">Nome do Domador</label>
                        <input
                          type="text"
                          value={tamer.name}
                          onChange={(e) => updateSheet((s) => ({ ...s, tamer: { ...s.tamer, name: e.target.value } }))}
                          className="mt-1 w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl px-3 py-2 text-sm font-semibold outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[11px] uppercase text-slate-400 font-semibold">Nível (1-20)</label>
                          <input
                            type="number" min={1} max={20}
                            value={tamer.level}
                            onChange={(e) => {
                              const nextLvl = Math.max(1, Math.min(20, Number(e.target.value) || 1));
                              updateSheet((s) => {
                                const oldTc = computeTamerCalc(s.tamer);
                                const nextTamerBase = { ...s.tamer, level: nextLvl };
                                const newTc = computeTamerCalc(nextTamerBase);
                                const tHp = (Number(s.tamer.hpCurrent) || 0) >= oldTc.hpMax
                                  ? newTc.hpMax
                                  : Math.min(newTc.hpMax, Number(s.tamer.hpCurrent) || 0);
                                const tPvin = (Number(s.tamer.pvinCurrent) || 0) >= oldTc.pvinMax
                                  ? newTc.pvinMax
                                  : Math.min(newTc.pvinMax, Number(s.tamer.pvinCurrent) || 0);
                                const nextTamer = { ...nextTamerBase, hpCurrent: tHp, pvinCurrent: tPvin };
                                const nextDigimons = s.digimons.map((d) => {
                                  const oldDc = computeDigimonCalc(d, s.tamer);
                                  const newDc = computeDigimonCalc(d, nextTamer);
                                  const curHp = Number.isFinite(Number(d.hpCurrent)) ? Number(d.hpCurrent) : oldDc.hpMax;
                                  const dHp = curHp >= oldDc.hpMax ? newDc.hpMax : Math.min(newDc.hpMax, curHp);
                                  return { ...d, hpCurrent: dHp };
                                });
                                return { ...s, tamer: nextTamer, digimons: nextDigimons };
                              });
                            }}
                            className="mt-1 w-full bg-slate-950 border border-cyan-500/40 rounded-xl px-3 py-2 text-sm font-bold text-cyan-300 outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] uppercase text-slate-400 font-semibold">XP Total</label>
                          <input
                            type="number" min={0}
                            value={tamer.xp}
                            onChange={(e) => updateSheet((s) => ({ ...s, tamer: { ...s.tamer, xp: Math.max(0, Number(e.target.value) || 0) } }))}
                            className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm outline-none"
                          />
                        </div>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="text-[11px] uppercase text-slate-400 font-semibold flex items-center justify-between">
                          <span>Arquétipo ({catalogs.arquetipos.live ? 'Ao Vivo' : 'Local'})</span>
                          <button onClick={() => setExpandedArchetype(!expandedArchetype)} className="text-cyan-400 text-[10px]">
                            {expandedArchetype ? 'Ocultar regra' : 'Ver regra'}
                          </button>
                        </label>
                        <select
                          value={tamer.archetype}
                          onChange={(e) => updateSheet((s) => ({ ...s, tamer: { ...s.tamer, archetype: e.target.value } }))}
                          className="mt-1 w-full bg-slate-950 border border-orange-500/40 rounded-xl px-3 py-2 text-sm font-medium text-orange-200 outline-none"
                        >
                          {catalogs.arquetipos.items.map((a) => (
                            <option key={a.id} value={a.name}>{a.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Barra XP */}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 gap-2">
                        <span>XP: <strong className="text-cyan-300">{tamer.xp}</strong> / {tamerStats.nextLvlXp}</span>
                        <div className="flex gap-2">
                          <span className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-bold">Proficiência +{prof}</span>
                          <span className="px-2 py-0.5 rounded bg-orange-500/10 border border-orange-500/30 text-orange-300 font-bold">{getUnlockedMilestone(tamer.level)}</span>
                        </div>
                      </div>
                      <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                        <div className="h-full bg-gradient-to-r from-cyan-500 to-orange-500 transition-all" style={{ width: `${tamerStats.xpProgress}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

                {expandedArchetype && selectedArchetypeObj && (
                  <div className="bg-slate-950/70 border border-orange-500/20 rounded-xl p-3 text-xs text-slate-300">
                    <span className="font-bold text-orange-400 uppercase mr-2">{selectedArchetypeObj.name}:</span>
                    {selectedArchetypeObj.desc}
                  </div>
                )}
              </section>

              {/* Atributos + PV / PVin */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <section className="lg:col-span-5 bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                      <Activity className="w-4 h-4" /> Atributos
                    </h2>
                    <span
                      title="5 pontos iniciais + 1 do Arquétipo (6 pts no Nv 1) + 1 ponto nos níveis 4, 8, 12, 16 e 19"
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                        tamerStats.remainingAttrPoints < 0
                          ? 'bg-rose-950/70 border-rose-500/50 text-rose-300'
                          : tamerStats.remainingAttrPoints > 0
                            ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
                            : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                      }`}
                    >
                      {tamerStats.totalAttrPoints} / {tamerStats.expectedAttrPoints} pts
                      {tamerStats.remainingAttrPoints > 0
                        ? ` (+${tamerStats.remainingAttrPoints} livre${tamerStats.remainingAttrPoints > 1 ? 's' : ''})`
                        : tamerStats.remainingAttrPoints < 0
                          ? ` (${Math.abs(tamerStats.remainingAttrPoints)} acima)`
                          : ' ✓'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: 'coragem', label: 'Coragem' },
                      { key: 'intelecto', label: 'Intelecto' },
                      { key: 'coracao', label: 'Coração' }
                    ].map((a) => (
                      <div key={a.key} className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex flex-col items-center gap-2">
                        <button
                          onClick={() => rollD20(`Domador: ${a.label}`, tamer.attrs[a.key])}
                          className="text-xs font-bold uppercase text-slate-300 hover:text-cyan-300 flex items-center gap-1"
                        >
                          {a.label} <Dices className="w-3 h-3 text-cyan-400" />
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => updateSheet((s) => {
                              const oldTc = computeTamerCalc(s.tamer);
                              const nextAttrs = { ...s.tamer.attrs, [a.key]: Math.max(0, (Number(s.tamer.attrs[a.key]) || 0) - 1) };
                              const nextTamerBase = { ...s.tamer, attrs: nextAttrs };
                              const newTc = computeTamerCalc(nextTamerBase);
                              const tHp = Math.min(newTc.hpMax, Number(s.tamer.hpCurrent) || 0);
                              const tPvin = Math.min(newTc.pvinMax, Number(s.tamer.pvinCurrent) || 0);
                              const nextTamer = { ...nextTamerBase, hpCurrent: tHp, pvinCurrent: tPvin };
                              const nextDigimons = a.key === 'coracao'
                                ? s.digimons.map((d) => {
                                    const oldDc = computeDigimonCalc(d, s.tamer);
                                    const newDc = computeDigimonCalc(d, nextTamer);
                                    const curHp = Number.isFinite(Number(d.hpCurrent)) ? Number(d.hpCurrent) : oldDc.hpMax;
                                    return { ...d, hpCurrent: Math.min(newDc.hpMax, curHp) };
                                  })
                                : s.digimons;
                              return { ...s, tamer: nextTamer, digimons: nextDigimons };
                            })}
                            className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center"
                          ><Minus className="w-3 h-3" /></button>
                          <span className="text-2xl font-black text-white w-7 text-center">{tamer.attrs[a.key]}</span>
                          <button
                            onClick={() => updateSheet((s) => {
                              const oldTc = computeTamerCalc(s.tamer);
                              const nextAttrs = { ...s.tamer.attrs, [a.key]: (Number(s.tamer.attrs[a.key]) || 0) + 1 };
                              const nextTamerBase = { ...s.tamer, attrs: nextAttrs };
                              const newTc = computeTamerCalc(nextTamerBase);
                              const tHp = (Number(s.tamer.hpCurrent) || 0) >= oldTc.hpMax ? newTc.hpMax : Number(s.tamer.hpCurrent) || 0;
                              const tPvin = (Number(s.tamer.pvinCurrent) || 0) >= oldTc.pvinMax ? newTc.pvinMax : Number(s.tamer.pvinCurrent) || 0;
                              const nextTamer = { ...nextTamerBase, hpCurrent: tHp, pvinCurrent: tPvin };
                              const nextDigimons = a.key === 'coracao'
                                ? s.digimons.map((d) => {
                                    const oldDc = computeDigimonCalc(d, s.tamer);
                                    const newDc = computeDigimonCalc(d, nextTamer);
                                    const curHp = Number.isFinite(Number(d.hpCurrent)) ? Number(d.hpCurrent) : oldDc.hpMax;
                                    return { ...d, hpCurrent: curHp >= oldDc.hpMax ? newDc.hpMax : curHp };
                                  })
                                : s.digimons;
                              return { ...s, tamer: nextTamer, digimons: nextDigimons };
                            })}
                            className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center"
                          ><Plus className="w-3 h-3" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase text-slate-400 block">Armadura</span>
                        <span className="text-xl font-black text-cyan-300">{tamerStats.def}</span>
                      </div>
                      <Shield className="w-5 h-5 text-cyan-500/50" />
                    </div>
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] uppercase text-slate-400 block">Deslocamento</span>
                        <span className="text-xl font-black text-orange-300">{tamerStats.speed}m</span>
                      </div>
                      <Zap className="w-5 h-5 text-orange-500/50" />
                    </div>
                  </div>
                </section>

                <section className="lg:col-span-7 bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-4">
                  {/* PV */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-bold text-rose-400 flex items-center gap-1.5"><Heart className="w-4 h-4" /> PV do Domador</span>
                      <div className="flex items-center gap-2 text-xs">
                        <input
                          type="number"
                          min={0}
                          max={tamerStats.hpMax}
                          value={tamer.hpCurrent ?? 0}
                          onChange={(e) => {
                            const raw = e.target.value === '' ? 0 : Number(e.target.value);
                            if (Number.isNaN(raw)) return;
                            updateSheet((s) => ({
                              ...s,
                              tamer: { ...s.tamer, hpCurrent: Math.max(0, Math.min(tamerStats.hpMax, raw)) }
                            }));
                          }}
                          className="w-14 bg-slate-950 border border-rose-500/40 focus:border-rose-400 rounded-lg px-1.5 py-0.5 text-center font-black text-base text-white outline-none"
                        />
                        <span className="text-slate-400 font-bold">/ {tamerStats.hpMax}</span>
                        <label className="bg-slate-950 border border-slate-700 rounded-lg px-2 py-0.5 text-[11px] text-sky-300">
                          PVT: <input type="number" min={0} value={tamer.hpTemp ?? 0} onChange={(e) => updateSheet((s) => ({ ...s, tamer: { ...s.tamer, hpTemp: Math.max(0, Number(e.target.value) || 0) } }))} className="w-10 bg-transparent outline-none font-bold text-center" />
                        </label>
                      </div>
                    </div>
                    <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                      <div className="h-full bg-gradient-to-r from-rose-600 to-rose-400 transition-all" style={{ width: `${Math.min(100, ((Number(tamer.hpCurrent) || 0) / Math.max(1, tamerStats.hpMax)) * 100)}%` }} />
                    </div>
                    <div className="flex gap-1.5 flex-wrap items-center">
                      {[-5, -1, 1, 5].map((d) => (
                        <button key={d} onClick={() => updateSheet((s) => ({ ...s, tamer: { ...s.tamer, hpCurrent: Math.max(0, Math.min(tamerStats.hpMax, (Number(s.tamer.hpCurrent) || 0) + d)) } }))}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${d < 0 ? 'bg-rose-950/60 border-rose-500/30 text-rose-300' : 'bg-emerald-950/60 border-emerald-500/30 text-emerald-300'}`}>
                          {d > 0 ? `+${d}` : d}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => updateSheet((s) => ({ ...s, tamer: { ...s.tamer, hpCurrent: tamerStats.hpMax } }))}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold border bg-cyan-950/60 hover:bg-cyan-900/70 border-cyan-500/40 text-cyan-300"
                      >
                        Máx ({tamerStats.hpMax})
                      </button>
                    </div>
                  </div>
                  {/* PVin */}
                  <div className="space-y-2 pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-cyan-400 flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> Pontos de Vínculo (PVin)</span>
                      <span className="text-xs"><strong className="text-base text-cyan-300">{tamer.pvinCurrent}</strong> / {tamerStats.pvinMax}</span>
                    </div>
                    <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                      <div className="h-full bg-gradient-to-r from-cyan-600 to-sky-400 transition-all" style={{ width: `${Math.min(100, (tamer.pvinCurrent / Math.max(1, tamerStats.pvinMax)) * 100)}%` }} />
                    </div>
                    <div className="flex gap-1.5 flex-wrap">
                      {[-5, -1, 1, 5].map((d) => (
                        <button key={d} onClick={() => updateSheet((s) => ({ ...s, tamer: { ...s.tamer, pvinCurrent: Math.max(0, Math.min(tamerStats.pvinMax, s.tamer.pvinCurrent + d)) } }))}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${d < 0 ? 'bg-slate-950 border-slate-700 text-slate-300' : 'bg-cyan-950/60 border-cyan-500/30 text-cyan-300'}`}>
                          {d > 0 ? `+${d}` : d}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>
              </div>

              {/* Perícias + Poderes + Condições */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <section className="lg:col-span-6 bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold uppercase text-cyan-400">Perícias do Domador (17)</h2>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {tamer.trainedSkills.length} / {tamerStats.maxSkills}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {TAMER_SKILLS.map((sk) => {
                      const trained = tamer.trainedSkills.includes(sk.id);
                      const bonus = (Number(tamer.attrs[sk.attr]) || 0) + (trained ? prof : 0);
                      return (
                        <div key={sk.id} className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs ${trained ? 'bg-cyan-950/40 border-cyan-500/40 text-cyan-100' : 'bg-slate-950/60 border-slate-800 text-slate-300'}`}>
                          <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                            <input type="checkbox" checked={trained} onChange={() => updateSheet((s) => ({
                              ...s, tamer: { ...s.tamer, trainedSkills: trained ? s.tamer.trainedSkills.filter((x) => x !== sk.id) : [...s.tamer.trainedSkills, sk.id] }
                            }))} className="accent-cyan-400" />
                            <span className="truncate font-medium">{sk.name}</span>
                          </label>
                          <button onClick={() => rollD20(`Perícia: ${sk.name}`, bonus)} className="ml-2 px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-cyan-600 text-cyan-300 hover:text-white font-bold">
                            +{bonus}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <div className="lg:col-span-6 space-y-4">
                  {/* Poderes */}
                  <section className="bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-sm font-bold uppercase text-orange-400">Poderes de Domador</h2>
                        <span className="text-[11px] text-slate-400">{tamer.powers.length} / {tamerStats.maxPowers} permitidos</span>
                      </div>
                      <button
                        onClick={() => setCatalogPicker({ type: 'poderes', search: '' })}
                        className="px-3 py-1.5 rounded-xl bg-orange-500/20 hover:bg-orange-500/30 border border-orange-500/40 text-orange-300 text-xs font-bold flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Catálogo Ao Vivo
                      </button>
                    </div>
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {tamer.powers.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-4">Nenhum poder adicionado.</p>
                      ) : tamer.powers.map((pw, idx) => (
                        <div key={pw.id + idx} className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-white">{pw.name}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">{pw.variableCost ? 'Variável' : `${pw.cost} PVin`}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">{pw.action}</span>
                            </div>
                            <p className="text-[11px] text-slate-400 mt-1">{pw.desc}</p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => {
                                const c = Number(pw.cost) || 0;
                                if (c > 0 && tamer.pvinCurrent < c) { showToast('PVin insuficiente!', 'error'); return; }
                                if (c > 0) updateSheet((s) => ({ ...s, tamer: { ...s.tamer, pvinCurrent: s.tamer.pvinCurrent - c } }));
                                addLog({ type: 'power', title: `Poder: ${pw.name}`, detail: `${pw.action}${c > 0 ? ` | -${c} PVin` : ''} — ${pw.desc}` });
                                showToast(`${pw.name} ativado!`, 'info');
                              }}
                              className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold"
                            >Usar</button>
                            <button onClick={() => updateSheet((s) => ({ ...s, tamer: { ...s.tamer, powers: s.tamer.powers.filter((_, i) => i !== idx) } }))} className="p-1 text-slate-500 hover:text-rose-400">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Condições Ao Vivo */}
                  <ConditionsSection
                    title="Condições Ativas (Domador)"
                    activeConditions={tamer.conditions}
                    allConditions={catalogs.condicoes.items}
                    isLive={catalogs.condicoes.live}
                    onToggle={(condName) => {
                      const active = tamer.conditions.includes(condName);
                      updateSheet((s) => ({
                        ...s,
                        tamer: {
                          ...s.tamer,
                          conditions: active
                            ? s.tamer.conditions.filter((x) => x !== condName)
                            : [...s.tamer.conditions, condName]
                        }
                      }));
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 2: DIGIMON PARCEIRO + ARMOR / JOGRESS / BURST              */}
          {/* ============================================================== */}
          {activeTab === 'digimon' && (
            <div className="space-y-4">
              {/* Seletor Parceiro 1 / 2 + Modo de Evolução */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex bg-slate-900 p-1 rounded-xl border border-slate-800">
                  {[0, 1].map((idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveDigimonIdx(idx)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition ${
                        activeDigimonIdx === idx ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Parceiro {idx + 1}
                    </button>
                  ))}
                </div>

                <div className="inline-flex bg-slate-900 p-1 rounded-xl border border-slate-800 flex-wrap gap-1">
                  {[
                    { id: 'normal', label: 'Linha Normal', color: 'bg-cyan-600' },
                    { id: 'armor', label: 'Armor', color: 'bg-amber-600' },
                    { id: 'jogress', label: 'Jogress (DNA)', color: 'bg-purple-600' },
                    { id: 'burst', label: 'Burst Mode', color: 'bg-rose-600' }
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => updateSheet((s) => {
                        const d = [...s.digimons];
                        d[activeDigimonIdx] = { ...d[activeDigimonIdx], mode: m.id };
                        return { ...s, digimons: d };
                      })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        digimon.mode === m.id ? `${m.color} text-white shadow` : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* PAINEL DIGIVICE DE EVOLUÇÃO */}
              <section className="bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950/30 border border-cyan-500/30 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-black uppercase text-cyan-300 flex items-center gap-2">
                    <Cpu className="w-4 h-4 text-orange-400" />
                    {digimon.mode === 'normal' ? 'Digievolução Tática' :
                     digimon.mode === 'armor' ? 'Evolução Armor (Digimental)' :
                     digimon.mode === 'jogress' ? 'Evolução Jogress (DNA)' : 'Modo Explosivo (Burst Mode)'}
                  </h2>
                  <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input type="checkbox" checked={autoEvoCost} onChange={(e) => setAutoEvoCost(e.target.checked)} className="accent-cyan-400" />
                    Descontar PVin e aplicar Cura/PVT automaticamente
                  </label>
                </div>

                {digimon.mode === 'normal' && (
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {NORMAL_STAGES.map((st) => {
                      const isCur = digimon.stage === st.id;
                      const locked = tamer.level < st.reqLevel;
                      return (
                        <button
                          key={st.id}
                          onClick={() => handleEvolveNormal(st.id)}
                          className={`p-2.5 rounded-xl border text-left transition ${
                            isCur ? 'bg-cyan-500/20 border-cyan-400 shadow' : 'bg-slate-950/70 border-slate-800 hover:border-cyan-500/40'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white">{st.short}</span>
                            {locked && <Lock className="w-3 h-3 text-slate-500" />}
                          </div>
                          <div className="text-[10px] text-cyan-400 mt-0.5">
                            {st.id === 'bebe2' ? 'Atrib -2 • 0 PVin' : `${st.cost} PVin • Nv ${st.reqLevel}+`}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                {digimon.mode === 'armor' && (
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-amber-950/30 border border-amber-500/40 rounded-xl p-3">
                    <div className="text-xs">
                      <span className="font-bold text-amber-300">Digimental: {digimon.armor.digimental}</span>
                      <span className="text-amber-200/80 ml-2">• +{digimon.armor.pvt} PVT</span>
                      {digimon.armor.passiveName && (
                        <p className="text-amber-100/80 mt-1"><strong>{digimon.armor.passiveName}:</strong> {digimon.armor.passiveDesc}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setCatalogPicker({ type: 'armor', search: '' })} className="px-3 py-1.5 rounded-lg bg-slate-900 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1">
                        <Search className="w-3.5 h-3.5" /> Catálogo Armor
                      </button>
                      <button onClick={() => handleActivateSpecialMode('armor')} className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold">
                        Ativar Armor (-3 PVin)
                      </button>
                    </div>
                  </div>
                )}

                {digimon.mode === 'jogress' && (
                  <div className="flex flex-wrap items-center justify-between gap-3 bg-purple-950/30 border border-purple-500/40 rounded-xl p-3">
                    <div className="text-xs">
                      <span className="font-bold text-purple-300 flex items-center gap-1"><Dna className="w-3.5 h-3.5" /> Fusão: {digimon.jogress.fusion || 'DNA'}</span>
                      {digimon.jogress.passiveName && (
                        <p className="text-purple-100/80 mt-1"><strong>{digimon.jogress.passiveName}:</strong> {digimon.jogress.passiveDesc}</p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setCatalogPicker({ type: 'jogress', search: '' })} className="px-3 py-1.5 rounded-lg bg-slate-900 border border-purple-500/40 text-purple-300 text-xs font-bold flex items-center gap-1">
                        <Search className="w-3.5 h-3.5" /> Catálogo Jogress
                      </button>
                      <button onClick={() => handleActivateSpecialMode('jogress')} className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold">
                        Ativar Jogress (-5 PVin)
                      </button>
                    </div>
                  </div>
                )}

                {digimon.mode === 'burst' && (
                  <div className="space-y-2 bg-rose-950/30 border border-rose-500/40 rounded-xl p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs">
                        <span className="font-bold text-rose-300">Base: {digimon.burst.baseForm} • +{digimon.burst.pvt} PVT</span>
                        {digimon.burst.passiveName && (
                          <p className="text-rose-100/80 mt-0.5"><strong>{digimon.burst.passiveName}:</strong> {digimon.burst.passiveDesc}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <button onClick={() => setCatalogPicker({ type: 'burst', search: '' })} className="px-3 py-1.5 rounded-lg bg-slate-900 border border-rose-500/40 text-rose-300 text-xs font-bold flex items-center gap-1">
                          <Search className="w-3.5 h-3.5" /> Catálogo Burst
                        </button>
                        <button onClick={() => handleActivateSpecialMode('burst')} className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold">
                          Ativar Burst (-8 PVin)
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-rose-500/20 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-rose-200">Turnos (máx 3):</span>
                        <button onClick={() => updateSheet((s) => { const d = [...s.digimons]; d[activeDigimonIdx].burst.turnsLeft = Math.max(0, d[activeDigimonIdx].burst.turnsLeft - 1); return { ...s, digimons: d }; })} className="w-6 h-6 rounded bg-rose-900 text-white font-bold">-</button>
                        <span className="font-black text-base text-rose-300">{digimon.burst.turnsLeft}</span>
                        <button onClick={() => updateSheet((s) => { const d = [...s.digimons]; d[activeDigimonIdx].burst.turnsLeft = Math.min(3, d[activeDigimonIdx].burst.turnsLeft + 1); return { ...s, digimons: d }; })} className="w-6 h-6 rounded bg-rose-900 text-white font-bold">+</button>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <label className="flex items-center gap-1.5 text-rose-300 font-bold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={digimon.burst.ruinMode}
                            onChange={(e) => updateSheet((s) => {
                              const d = [...s.digimons];
                              d[activeDigimonIdx].burst.ruinMode = e.target.checked;
                              return { ...s, digimons: d };
                            })}
                            className="accent-rose-500"
                          />
                          <Skull className="w-3.5 h-3.5" /> Modo Ruína (+2d Dano | CD 18 Vontade)
                        </label>
                        {digimon.burst.ruinMode && (
                          <button
                            onClick={() => {
                              const res = parseAndRollDice('3d10', 0, 0);
                              addLog({ type: 'fail', title: 'Degeneração (Modo Ruína)', total: res.total, detail: `3d10 → [${res.rolls.join(', ')}] de dano interno!`, dice3d: { sides: 10, rolls: res.rolls, bonus: 0, mode: 'damage' } });
                            }}
                            className="px-2 py-1 rounded bg-rose-900/80 border border-rose-400 text-rose-100 text-[11px] font-bold"
                          >
                            Rolar Degeneração (3d10)
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </section>

              {/* Card Identidade + Retrato Automático + PV + Status */}
              <section className="bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-4">
                <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
                  <div className="flex flex-col items-center gap-1.5">
                    <DigimonPortrait
                      name={digiStats.activeForm.name}
                      customPhoto={digiStats.activeForm.photo}
                      onUpload={(dataUrl) => updateSheet((s) => {
                        const d = [...s.digimons];
                        const cur = d[activeDigimonIdx];
                        if (cur.mode === 'normal') cur.forms[cur.stage].photo = dataUrl;
                        else cur[cur.mode].photo = dataUrl;
                        return { ...s, digimons: d };
                      })}
                    />
                    {digimon.mode === 'normal' && (
                      <button
                        onClick={() => setCatalogPicker({ type: 'digimons', search: '' })}
                        className="w-full px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-300 text-[11px] font-bold flex items-center justify-center gap-1"
                      >
                        <Search className="w-3 h-3" /> Catálogo ({catalogs.digimons.items.length})
                      </button>
                    )}
                  </div>

                  <div className="flex-1 w-full space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                      <div>
                        <label className="text-[11px] uppercase text-slate-400 font-semibold">Nome do Digimon</label>
                        <input
                          type="text"
                          value={digiStats.activeForm.name}
                          onChange={(e) => updateSheet((s) => {
                            const d = [...s.digimons];
                            const cur = d[activeDigimonIdx];
                            if (cur.mode === 'normal') cur.forms[cur.stage].name = e.target.value;
                            else cur[cur.mode].name = e.target.value;
                            return { ...s, digimons: d };
                          })}
                          className="mt-1 w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl px-3 py-2 text-sm font-bold text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] uppercase text-slate-400 font-semibold">Tipo</label>
                        <select
                          value={digiStats.activeForm.type}
                          onChange={(e) => updateSheet((s) => {
                            const d = [...s.digimons];
                            const cur = d[activeDigimonIdx];
                            if (cur.mode === 'normal') cur.forms[cur.stage].type = e.target.value;
                            else cur[cur.mode].type = e.target.value;
                            return { ...s, digimons: d };
                          })}
                          className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-cyan-200 outline-none"
                        >
                          {DIGIMON_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] uppercase text-slate-400 font-semibold">Elemento 1</label>
                        <select
                          value={digiStats.activeForm.element || 'Neutro'}
                          onChange={(e) => updateSheet((s) => {
                            const d = [...s.digimons];
                            const cur = d[activeDigimonIdx];
                            if (cur.mode === 'normal') cur.forms[cur.stage].element = e.target.value;
                            else cur[cur.mode].element = e.target.value;
                            return { ...s, digimons: d };
                          })}
                          className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-orange-200 outline-none"
                        >
                          {DIGIMON_ELEMENTS.map((el) => <option key={el} value={el}>{el}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] uppercase text-slate-400 font-semibold">Elemento 2 (Opc.)</label>
                        <select
                          value={digiStats.activeForm.element2 || ''}
                          onChange={(e) => updateSheet((s) => {
                            const d = [...s.digimons];
                            const cur = d[activeDigimonIdx];
                            if (cur.mode === 'normal') cur.forms[cur.stage].element2 = e.target.value;
                            else cur[cur.mode].element2 = e.target.value;
                            return { ...s, digimons: d };
                          })}
                          className="mt-1 w-full bg-slate-950 border border-slate-700 focus:border-orange-400 rounded-xl px-3 py-2 text-sm text-amber-200 outline-none"
                        >
                          <option value="">Nenhum</option>
                          {DIGIMON_ELEMENTS.map((el) => <option key={el} value={el}>{el}</option>)}
                        </select>
                      </div>
                    </div>

                    {/* 5 Boxes de Combate */}
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                      {[
                        { label: 'Armadura', val: digiStats.def, color: 'text-cyan-300' },
                        { label: 'CD Hab.', val: digiStats.cd, color: 'text-purple-300' },
                        { label: 'Bôn. For', val: formatMod(digiStats.atkBonus), color: 'text-orange-300' },
                        { label: 'Bôn. Esp', val: formatMod(digiStats.skillBonus), color: 'text-sky-300' },
                        { label: 'Desloc.', val: `${digiStats.speed}m`, color: 'text-emerald-300' }
                      ].map((b) => (
                        <div key={b.label} className="bg-slate-950 border border-slate-800 rounded-xl p-2 text-center">
                          <span className="text-[10px] uppercase text-slate-400 block">{b.label}</span>
                          <span className={`text-lg font-black ${b.color}`}>{b.val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Barra de PV do Digimon (PVT absorve dano primeiro; Armor quebra em 0 PVT) */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-emerald-400 flex items-center gap-1.5"><Heart className="w-4 h-4" /> PV do Digimon</span>
                      {(Number(digimon.hpTemp) || 0) > 0 && (
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-200">
                          Efetivo: {(Number(digimon.hpCurrent) || 0) + (Number(digimon.hpTemp) || 0)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <input
                        type="number"
                        min={0}
                        max={digiStats.hpMax}
                        value={digimon.hpCurrent ?? 0}
                        onChange={(e) => {
                          const raw = e.target.value === '' ? 0 : Number(e.target.value);
                          if (Number.isNaN(raw)) return;
                          updateSheet((s) => {
                            const d = [...s.digimons];
                            const curCalc = computeDigimonCalc(d[activeDigimonIdx], s.tamer);
                            d[activeDigimonIdx] = {
                              ...d[activeDigimonIdx],
                              hpCurrent: Math.max(0, Math.min(curCalc.hpMax, raw))
                            };
                            return { ...s, digimons: d };
                          });
                        }}
                        className="w-16 bg-slate-950 border border-emerald-500/40 focus:border-emerald-400 rounded-lg px-1.5 py-0.5 text-center text-base font-black text-white outline-none"
                      />
                      <span className="text-slate-400 font-bold">/ {digiStats.hpMax}</span>
                      <label className="bg-slate-950 border border-amber-500/40 rounded-lg px-2 py-0.5 text-[11px] text-amber-300">
                        PVT: <input type="number" min={0} value={digimon.hpTemp ?? 0} onChange={(e) => updateSheet((s) => {
                          const d = [...s.digimons];
                          d[activeDigimonIdx] = { ...d[activeDigimonIdx], hpTemp: Math.max(0, Number(e.target.value) || 0) };
                          return { ...s, digimons: d };
                        })} className="w-12 bg-transparent outline-none font-bold text-center" />
                      </label>
                    </div>
                  </div>
                  <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800 flex">
                    <div className="h-full bg-gradient-to-r from-emerald-600 to-cyan-400 transition-all" style={{ width: `${Math.min(100, ((Number(digimon.hpCurrent) || 0) / Math.max(1, digiStats.hpMax)) * 100)}%` }} />
                  </div>
                  <div className="flex gap-1.5 flex-wrap items-center">
                    {[-10, -5, -1, 1, 5, 10].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => handleDigimonHpDelta(delta)}
                        className={`px-2 py-1 rounded-lg text-xs font-bold border ${delta < 0 ? 'bg-rose-950/60 border-rose-500/30 text-rose-300' : 'bg-emerald-950/60 border-emerald-500/30 text-emerald-300'}`}
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => updateSheet((s) => {
                        const d = [...s.digimons];
                        const curCalc = computeDigimonCalc(d[activeDigimonIdx], s.tamer);
                        d[activeDigimonIdx] = { ...d[activeDigimonIdx], hpCurrent: curCalc.hpMax };
                        return { ...s, digimons: d };
                      })}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold border bg-cyan-950/60 hover:bg-cyan-900/70 border-cyan-500/40 text-cyan-300"
                    >
                      Máx ({digiStats.hpMax})
                    </button>
                  </div>
                </div>
              </section>

              {/* Atributos + Perícias do Digimon */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <section className="lg:col-span-5 bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                      <Activity className="w-4 h-4" /> Atributos (Base → Efetivo)
                    </h2>
                    <span
                      title="8 pontos iniciais na base Novato (máx. 4 por atributo no Nv 1) + 1 ponto nos níveis 4, 8, 12, 16 e 19"
                      className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                        digiStats.remainingAttrPoints < 0
                          ? 'bg-rose-950/70 border-rose-500/50 text-rose-300'
                          : digiStats.remainingAttrPoints > 0
                            ? 'bg-amber-950/70 border-amber-500/50 text-amber-300'
                            : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                      }`}
                    >
                      {digiStats.totalAttrPoints} / {digiStats.expectedAttrPoints} pts
                      {digiStats.remainingAttrPoints > 0
                        ? ` (+${digiStats.remainingAttrPoints} livre${digiStats.remainingAttrPoints > 1 ? 's' : ''})`
                        : digiStats.remainingAttrPoints < 0
                          ? ` (${Math.abs(digiStats.remainingAttrPoints)} acima)`
                          : ' ✓'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Base Novato: <strong className="text-slate-300">8 pts</strong> iniciais (máx. 4/atrib no Nv 1) e <strong className="text-cyan-300">+1 pt</strong> nos níveis 4, 8, 12, 16 e 19.
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { key: 'forca', label: 'Força' },
                      { key: 'espirito', label: 'Espírito' },
                      { key: 'agilidade', label: 'Agilidade' },
                      { key: 'resistencia', label: 'Resistência' }
                    ].map((a) => (
                      <div key={a.key} className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex flex-col items-center gap-1">
                        <button onClick={() => rollD20(`${digiStats.activeForm.name}: ${a.label}`, digiStats.eff[a.key])} className="text-xs font-bold uppercase text-slate-300 hover:text-cyan-300 flex items-center gap-1">
                          {a.label} <Dices className="w-3 h-3 text-cyan-400" />
                        </button>
                        <div className={`text-2xl font-black ${digiStats.eff[a.key] < 0 ? 'text-rose-400' : 'text-cyan-300'}`}>
                          {digiStats.eff[a.key]}
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                          <span>Base (Novato):</span>
                          <button onClick={() => updateSheet((s) => {
                            const d = [...s.digimons];
                            const cur = d[activeDigimonIdx];
                            const oldCalc = computeDigimonCalc(cur, s.tamer);
                            const oldVal = Number(cur.attrs[a.key]) || 0;
                            const nextVal = Math.max(0, oldVal - 1);
                            const nextCur = { ...cur, attrs: { ...cur.attrs, [a.key]: nextVal } };
                            const newCalc = computeDigimonCalc(nextCur, s.tamer);
                            const curHp = Number.isFinite(Number(cur.hpCurrent)) ? Number(cur.hpCurrent) : oldCalc.hpMax;
                            const nextHp = Math.min(newCalc.hpMax, curHp);
                            d[activeDigimonIdx] = { ...nextCur, hpCurrent: nextHp };
                            return { ...s, digimons: d };
                          })} className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center">-</button>
                          <span className="font-bold text-white w-4 text-center">{digimon.attrs[a.key]}</span>
                          <button onClick={() => updateSheet((s) => {
                            const d = [...s.digimons];
                            const cur = d[activeDigimonIdx];
                            const oldCalc = computeDigimonCalc(cur, s.tamer);
                            const oldVal = Number(cur.attrs[a.key]) || 0;
                            const nextVal = oldVal + 1;
                            const nextCur = { ...cur, attrs: { ...cur.attrs, [a.key]: nextVal } };
                            const newCalc = computeDigimonCalc(nextCur, s.tamer);
                            const curHp = Number.isFinite(Number(cur.hpCurrent)) ? Number(cur.hpCurrent) : oldCalc.hpMax;
                            const nextHp = curHp >= oldCalc.hpMax ? newCalc.hpMax : curHp;
                            d[activeDigimonIdx] = { ...nextCur, hpCurrent: nextHp };
                            return { ...s, digimons: d };
                          })} className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 flex items-center justify-center">+</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="lg:col-span-7 bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold uppercase text-cyan-400">Perícias do Digimon (14)</h2>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      {digimon.trainedSkills.length} / {digiStats.maxSkills}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {DIGIMON_SKILLS.map((sk) => {
                      const trained = digimon.trainedSkills.includes(sk.id);
                      const bonus = digiStats.eff[sk.attr] + (trained ? prof : 0);
                      return (
                        <div key={sk.id} className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs ${trained ? 'bg-orange-950/30 border-orange-500/40 text-orange-100' : 'bg-slate-950/60 border-slate-800 text-slate-300'}`}>
                          <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                            <input type="checkbox" checked={trained} onChange={() => updateSheet((s) => {
                              const d = [...s.digimons];
                              d[activeDigimonIdx].trainedSkills = trained
                                ? d[activeDigimonIdx].trainedSkills.filter((x) => x !== sk.id)
                                : [...d[activeDigimonIdx].trainedSkills, sk.id];
                              return { ...s, digimons: d };
                            })} className="accent-orange-400" />
                            <span className="truncate font-medium">{sk.name}</span>
                          </label>
                          <button onClick={() => rollD20(`${digiStats.activeForm.name}: ${sk.name}`, bonus)} className="ml-2 px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-orange-500 text-orange-300 hover:text-white font-bold">
                            {formatMod(bonus)}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* ATAQUES + CALCULADORA DE VANTAGEM */}
              <section className="bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-bold uppercase text-orange-400 flex items-center gap-2">
                    <Swords className="w-4 h-4" /> Ataques & Técnicas
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
                    <span className="text-[11px] font-bold text-slate-400 uppercase">Alvo:</span>
                    <select value={targetType} onChange={(e) => setTargetType(e.target.value)} className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs outline-none">
                      <option value="">Tipo</option>
                      {DIGIMON_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <select value={targetElement} onChange={(e) => setTargetElement(e.target.value)} className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs outline-none">
                      <option value="">Elem. 1</option>
                      {DIGIMON_ELEMENTS.map((el) => <option key={el} value={el}>{el}</option>)}
                    </select>
                    <select value={targetElement2} onChange={(e) => setTargetElement2(e.target.value)} className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs outline-none">
                      <option value="">Elem. 2</option>
                      {DIGIMON_ELEMENTS.map((el) => <option key={el} value={el}>{el}</option>)}
                    </select>
                    <span className={`px-2 py-0.5 rounded text-xs font-black ${
                      advPreview.total > 0 ? 'bg-emerald-500/20 text-emerald-300' :
                      advPreview.total < 0 ? 'bg-rose-500/20 text-rose-300' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {advPreview.total > 0 ? `+${advPreview.total}d` : advPreview.total < 0 ? `${advPreview.total}d` : 'Normal'}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {(digiStats.activeForm.attacks || []).map((atk, idx) => (
                    <div key={atk.id || idx} className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white">{atk.name}</span>
                          <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">{atk.dice} + {atk.attr.toUpperCase()}</span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-orange-500/15 text-orange-300">{atk.element || digiStats.activeForm.element}</span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">{atk.pvin} PVin • {atk.action}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button onClick={() => handleRollAttackHit(atk)} className="px-2.5 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold">
                            Rolar Acerto
                          </button>
                          <button onClick={() => handleRollAttackDamage(atk)} className="px-2.5 py-1 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold">
                            Rolar Dano
                          </button>
                          <button
                            onClick={() => updateSheet((s) => {
                              const d = [...s.digimons];
                              const cur = d[activeDigimonIdx];
                              if (cur.mode === 'normal') cur.forms[cur.stage].attacks = cur.forms[cur.stage].attacks.filter((_, i) => i !== idx);
                              else cur[cur.mode].attacks = cur[cur.mode].attacks.filter((_, i) => i !== idx);
                              return { ...s, digimons: d };
                            })}
                            className="p-1 text-slate-500 hover:text-rose-400"
                          ><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                      {atk.desc && <p className="text-xs text-slate-400">{atk.desc}</p>}
                    </div>
                  ))}
                </div>

                <button
                  onClick={() => updateSheet((s) => {
                    const d = [...s.digimons];
                    const cur = d[activeDigimonIdx];
                    const newAtk = { id: 'atk-' + Date.now(), name: 'Novo Ataque', dice: '2d6', attr: 'forca', pvin: 0, element: digiStats.activeForm.element, action: 'Padrão', desc: '' };
                    if (cur.mode === 'normal') cur.forms[cur.stage].attacks = [...(cur.forms[cur.stage].attacks || []), newAtk];
                    else cur[cur.mode].attacks = [...(cur[cur.mode].attacks || []), newAtk];
                    return { ...s, digimons: d };
                  })}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar Ataque
                </button>
              </section>

              {/* Passivas + Condições do Digimon */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <section className="bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold uppercase text-cyan-400">Passivas do Digimon</h2>
                    <button
                      onClick={() => setCatalogPicker({ type: 'passivas', search: '' })}
                      className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 text-xs font-bold flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Catálogo Ao Vivo
                    </button>
                  </div>
                  <div className="space-y-2">
                    {(digimon.passives || []).map((p, idx) => (
                      <div key={p.id || idx} className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5 flex justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-cyan-200">{p.name}</span>
                          <p className="text-[11px] text-slate-400">{p.desc}</p>
                        </div>
                        <button onClick={() => updateSheet((s) => {
                          const d = [...s.digimons];
                          d[activeDigimonIdx].passives = d[activeDigimonIdx].passives.filter((_, i) => i !== idx);
                          return { ...s, digimons: d };
                        })} className="text-slate-500 hover:text-rose-400"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    ))}
                  </div>
                </section>

                <ConditionsSection
                  title="Condições Ativas (Digimon)"
                  activeConditions={digimon.conditions}
                  allConditions={catalogs.condicoes.items}
                  isLive={catalogs.condicoes.live}
                  onToggle={(condName) => {
                    const active = digimon.conditions.includes(condName);
                    updateSheet((s) => {
                      const d = [...s.digimons];
                      d[activeDigimonIdx] = {
                        ...d[activeDigimonIdx],
                        conditions: active
                          ? d[activeDigimonIdx].conditions.filter((x) => x !== condName)
                          : [...d[activeDigimonIdx].conditions, condName]
                      };
                      return { ...s, digimons: d };
                    });
                  }}
                />
              </div>

              {/* Tabela Dinâmica de Vantagens & Fraquezas (Tipo e Elemento) */}
              <AdvantagesSection
                digimonName={digiStats.activeForm.name}
                type={digiStats.activeForm.type}
                element={digiStats.activeForm.element}
                element2={digiStats.activeForm.element2}
              />
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 3: INVENTÁRIO, LOJA AO VIVO & BITS                         */}
          {/* ============================================================== */}
          {activeTab === 'inventory' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <section className="bg-slate-900/80 border border-amber-500/30 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold uppercase text-amber-400 flex items-center gap-2"><Coins className="w-4 h-4" /> Bits (B$)</h2>
                    <span className="text-2xl font-black text-amber-300">{currentSheet.inventory.bits.toLocaleString('pt-BR')} B$</span>
                  </div>
                  <div className="flex gap-2">
                    <input type="number" placeholder="Valor..." value={bitsDelta} onChange={(e) => setBitsDelta(e.target.value)} className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs outline-none" />
                    <button onClick={() => { const v = Number(bitsDelta) || 0; if (!v) return; updateSheet((s) => ({ ...s, inventory: { ...s.inventory, bits: s.inventory.bits + v } })); setBitsDelta(''); }} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold">+ Ganhar</button>
                    <button onClick={() => { const v = Number(bitsDelta) || 0; if (!v) return; updateSheet((s) => ({ ...s, inventory: { ...s.inventory, bits: Math.max(0, s.inventory.bits - v) } })); setBitsDelta(''); }} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold">- Gastar</button>
                  </div>
                </section>

                <section className="bg-slate-900/80 border border-cyan-500/30 rounded-2xl p-4 space-y-2">
                  <h2 className="text-sm font-bold uppercase text-cyan-400 flex items-center gap-2"><Sparkles className="w-4 h-4" /> Plug-in Ativo (Card Slash)</h2>
                  <div className="flex gap-2">
                    <input type="text" placeholder="Nenhum Plug-in ativo..." value={currentSheet.inventory.activePlugin} onChange={(e) => updateSheet((s) => ({ ...s, inventory: { ...s.inventory, activePlugin: e.target.value } }))} className="flex-1 bg-slate-950 border border-cyan-500/30 rounded-xl px-3 py-2 text-xs text-cyan-200 outline-none" />
                    {currentSheet.inventory.activePlugin && (
                      <button onClick={() => updateSheet((s) => ({ ...s, inventory: { ...s.inventory, activePlugin: '' } }))} className="px-2.5 rounded-xl bg-slate-800 text-xs">Limpar</button>
                    )}
                  </div>
                </section>
              </div>

              <section className="bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold uppercase text-cyan-400">Mochila & Equipamentos</h2>
                    <span className={`text-xs font-bold ${inventoryStats.usedSpace > 10 ? 'text-rose-400' : 'text-slate-400'}`}>
                      Espaço: {inventoryStats.usedSpace} / 10
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {(() => {
                      const items = currentSheet.inventory.items || [];
                      const uniqueCount = new Set(items.map((x) => normalizeText(x.name))).size;
                      if (items.length <= uniqueCount) return null;
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            updateSheet((s) => ({
                              ...s,
                              inventory: { ...s.inventory, items: mergeDuplicateInventoryItems(s.inventory.items) }
                            }));
                            showToast('Itens repetidos agrupados em uma única linha!', 'success');
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-cyan-950/70 hover:bg-cyan-900/70 border border-cyan-500/40 text-cyan-300 text-xs font-bold"
                        >
                          Agrupar Repetidos
                        </button>
                      );
                    })()}
                    <button
                      onClick={() => setCatalogPicker({ type: 'itens', search: '' })}
                      className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1.5"
                    >
                      <ShoppingBag className="w-4 h-4" /> Loja / Catálogo Ao Vivo ({catalogs.itens.items.length})
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {(currentSheet.inventory.items || []).length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-4">Sua mochila está vazia. Use a Loja ou adicione um item abaixo.</p>
                  ) : (currentSheet.inventory.items || []).map((it) => {
                    const qty = Math.max(1, Number(it.qty) || 1);
                    const unitSpace = Math.max(0, Number(it.space) || 0);
                    return (
                      <div key={it.id} className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md bg-cyan-500/20 border border-cyan-500/40 text-cyan-200 text-xs font-black">
                              {qty}x
                            </span>
                            <span className="text-xs font-bold text-white">{it.name}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300">{it.category}</span>
                            <span className="text-[10px] text-slate-400">
                              Espaço: <strong className="text-slate-200">{unitSpace * qty}</strong>
                              {qty > 1 && unitSpace > 0 ? ` (${unitSpace}/un)` : ''}
                            </span>
                          </div>
                          {it.desc && <p className="text-[11px] text-slate-400 mt-1">{it.desc}</p>}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <div className="inline-flex items-center bg-slate-900 border border-slate-700 rounded-lg overflow-hidden">
                            <button
                              type="button"
                              title="Diminuir quantidade (-1)"
                              onClick={() => updateSheet((s) => ({
                                ...s,
                                inventory: {
                                  ...s.inventory,
                                  items: s.inventory.items
                                    .map((x) => (x.id === it.id ? { ...x, qty: (Number(x.qty) || 1) - 1 } : x))
                                    .filter((x) => (Number(x.qty) || 0) > 0)
                                }
                              }))}
                              className="px-2 py-1 hover:bg-rose-950/80 text-rose-300 text-xs font-black"
                            >
                              -
                            </button>
                            <input
                              type="number"
                              min={1}
                              value={qty}
                              onChange={(e) => {
                                const val = Math.max(1, Math.floor(Number(e.target.value) || 1));
                                updateSheet((s) => ({
                                  ...s,
                                  inventory: {
                                    ...s.inventory,
                                    items: s.inventory.items.map((x) => (x.id === it.id ? { ...x, qty: val } : x))
                                  }
                                }));
                              }}
                              className="w-10 bg-transparent text-center text-xs font-black text-white outline-none"
                            />
                            <button
                              type="button"
                              title="Aumentar quantidade (+1)"
                              onClick={() => updateSheet((s) => ({
                                ...s,
                                inventory: {
                                  ...s.inventory,
                                  items: s.inventory.items.map((x) => (x.id === it.id ? { ...x, qty: (Number(x.qty) || 1) + 1 } : x))
                                }
                              }))}
                              className="px-2 py-1 hover:bg-emerald-950/80 text-emerald-300 text-xs font-black"
                            >
                              +
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => updateSheet((s) => ({
                              ...s,
                              inventory: {
                                ...s.inventory,
                                items: s.inventory.items
                                  .map((x) => (x.id === it.id ? { ...x, qty: (Number(x.qty) || 1) - 1 } : x))
                                  .filter((x) => (Number(x.qty) || 0) > 0)
                              }
                            }))}
                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                          >
                            Usar (-1)
                          </button>
                          <button
                            type="button"
                            title="Remover todos deste item"
                            onClick={() => updateSheet((s) => ({
                              ...s,
                              inventory: { ...s.inventory, items: s.inventory.items.filter((x) => x.id !== it.id) }
                            }))}
                            className="p-1 text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 pt-3 border-t border-slate-800 items-end">
                  <div className="sm:col-span-4">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Item Customizado</label>
                    <input type="text" placeholder="Ex.: Kit Médico" value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl px-3 py-1.5 text-xs outline-none" />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="text-[10px] uppercase font-bold text-cyan-400 block mb-1">Qtd</label>
                    <input type="number" min={1} value={newItem.qty} onChange={(e) => setNewItem({ ...newItem, qty: Math.max(1, Number(e.target.value) || 1) })} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-center font-bold outline-none" />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Espaço</label>
                    <input type="number" min={0} value={newItem.space} onChange={(e) => setNewItem({ ...newItem, space: Math.max(0, Number(e.target.value) || 0) })} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-2 py-1.5 text-xs text-center outline-none" />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Descrição</label>
                    <input type="text" placeholder="Efeito ou observação..." value={newItem.desc} onChange={(e) => setNewItem({ ...newItem, desc: e.target.value })} className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs outline-none" />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newItem.name.trim()) return;
                      updateSheet((s) => ({
                        ...s,
                        inventory: { ...s.inventory, items: addOrStackInventoryItem(s.inventory.items, newItem) }
                      }));
                      showToast(`${newItem.qty}x ${newItem.name.trim()} adicionado à mochila!`, 'success');
                      setNewItem({ name: '', qty: 1, space: 1, category: 'Consumível', desc: '' });
                    }}
                    className="sm:col-span-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold py-2"
                  >
                    Adicionar
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* ============================================================== */}
          {/* ABA 4: PERSONAGEM & DIÁRIO DE SESSÕES                          */}
          {/* ============================================================== */}
          {activeTab === 'lore' && (
            <div className="space-y-4">
              <section className="bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-3">
                <h2 className="text-sm font-bold uppercase text-cyan-400">História & Digivice</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { key: 'appearance', label: 'Aparência' },
                    { key: 'personality', label: 'Personalidade' },
                    { key: 'history', label: 'História' },
                    { key: 'digivice', label: 'Digivice & Notas' }
                  ].map((f) => (
                    <div key={f.key}>
                      <label className="text-[11px] uppercase text-slate-400 font-semibold">{f.label}</label>
                      <textarea rows={3} value={currentSheet.lore[f.key] || ''} onChange={(e) => updateSheet((s) => ({ ...s, lore: { ...s.lore, [f.key]: e.target.value } }))} className="mt-1 w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs outline-none" />
                    </div>
                  ))}
                </div>
              </section>

              <section className="bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-sm font-bold uppercase text-orange-400">Diário de Sessões</h2>
                  <div className="flex items-center gap-2 text-[11px] flex-wrap">
                    <span className="px-2 py-0.5 rounded-lg bg-cyan-950/60 border border-cyan-500/30 text-cyan-300 font-bold">
                      XP Atual: {(Number(tamer.xp) || 0).toLocaleString('pt-BR')} XP
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-amber-950/60 border border-amber-500/30 text-amber-300 font-bold">
                      Bits Atuais: {(Number(currentSheet.inventory.bits) || 0).toLocaleString('pt-BR')} B$
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                  <div className="sm:col-span-2">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Data</label>
                    <input
                      type="date"
                      value={newSession.date}
                      onChange={(e) => setNewSession({ ...newSession, date: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl px-2 py-1.5 text-xs outline-none"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Resumo da Sessão</label>
                    <input
                      type="text"
                      placeholder="Ex.: Sessão 02 — Emboscada na Praia"
                      value={newSession.title}
                      onChange={(e) => setNewSession({ ...newSession, title: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl px-3 py-1.5 text-xs outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[10px] uppercase font-bold text-cyan-400 block mb-1">XP Ganho</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="Ex.: 300"
                      value={newSession.xp}
                      onChange={(e) => setNewSession({ ...newSession, xp: e.target.value })}
                      className="w-full bg-slate-950 border border-cyan-500/40 focus:border-cyan-400 rounded-xl px-2.5 py-1.5 text-xs font-bold text-cyan-200 outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[10px] uppercase font-bold text-amber-400 block mb-1">Bits (B$)</label>
                    <input
                      type="number"
                      min={0}
                      placeholder="Ex.: 250"
                      value={newSession.bits}
                      onChange={(e) => setNewSession({ ...newSession, bits: e.target.value })}
                      className="w-full bg-slate-950 border border-amber-500/40 focus:border-amber-400 rounded-xl px-2.5 py-1.5 text-xs font-bold text-amber-200 outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const xpVal = Math.max(0, Number(newSession.xp) || 0);
                      const bitsVal = Math.max(0, Number(newSession.bits) || 0);
                      const cleanTitle = newSession.title.trim() || (xpVal > 0 || bitsVal > 0 ? `Sessão ${(currentSheet.sessions?.length || 0) + 1}` : '');
                      if (!cleanTitle) {
                        showToast('Digite o resumo da sessão ou informe XP / Bits ganhos.', 'info');
                        return;
                      }
                      const sesObj = {
                        id: 'ses-' + Date.now(),
                        date: newSession.date || new Date().toISOString().slice(0, 10),
                        title: cleanTitle,
                        xp: xpVal,
                        bits: bitsVal,
                        applied: Boolean(autoApplySession)
                      };
                      updateSheet((s) => ({
                        ...s,
                        tamer: autoApplySession
                          ? { ...s.tamer, xp: (Number(s.tamer.xp) || 0) + xpVal }
                          : s.tamer,
                        inventory: autoApplySession
                          ? { ...s.inventory, bits: (Number(s.inventory.bits) || 0) + bitsVal }
                          : s.inventory,
                        sessions: [sesObj, ...(s.sessions || [])]
                      }));
                      setNewSession({ date: new Date().toISOString().slice(0, 10), title: '', xp: '', bits: '' });
                      showToast(
                        autoApplySession
                          ? `Sessão registrada! +${xpVal} XP e +${bitsVal} B$ aplicados à ficha.`
                          : `Sessão registrada! Clique em "Aplicar" quando quiser somar XP e Bits.`,
                        'success'
                      );
                    }}
                    className="sm:col-span-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-bold py-2"
                  >
                    Registrar
                  </button>
                </div>

                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoApplySession}
                    onChange={(e) => setAutoApplySession(e.target.checked)}
                    className="accent-orange-400"
                  />
                  Somar XP e Bits na ficha automaticamente ao clicar em Registrar
                </label>

                <div className="space-y-2">
                  {(currentSheet.sessions || []).length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-4">Nenhuma sessão registrada ainda.</p>
                  ) : (currentSheet.sessions || []).map((ses) => (
                    <div key={ses.id} className="bg-slate-950/80 border border-slate-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-slate-400 mr-2">{ses.date}</span>
                        <span className="text-xs font-bold text-white">{ses.title}</span>
                        <div className="flex items-center gap-2 mt-1 text-[11px]">
                          <span className="px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-bold">+{Number(ses.xp) || 0} XP</span>
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 font-bold">+{Number(ses.bits) || 0} B$</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {ses.applied ? (
                          <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1"><Check className="w-3.5 h-3.5" /> Aplicado</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              updateSheet((s) => ({
                                ...s,
                                tamer: { ...s.tamer, xp: (Number(s.tamer.xp) || 0) + (Number(ses.xp) || 0) },
                                inventory: { ...s.inventory, bits: (Number(s.inventory.bits) || 0) + (Number(ses.bits) || 0) },
                                sessions: s.sessions.map((x) => (x.id === ses.id ? { ...x, applied: true } : x))
                              }));
                              showToast(`+${Number(ses.xp) || 0} XP e +${Number(ses.bits) || 0} B$ aplicados!`, 'success');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                          >
                            Aplicar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => updateSheet((s) => ({ ...s, sessions: s.sessions.filter((x) => x.id !== ses.id) }))}
                          className="text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
              </div>
            </div>
          )}
        </main>

        {/* PAINEL LATERAL: ROLADOR & CHAT (100% ALTURA E RETRÁTIL NO MODO TABULEIRO) */}
        {(!isVttMode || boardChatOpen) && (
        <aside className={
          isVttMode
            ? 'hidden lg:flex flex-col w-80 xl:w-[360px] shrink-0 bg-slate-900/95 border-l border-cyan-500/25 p-3 h-full'
            : 'hidden lg:flex flex-col w-80 xl:w-96 shrink-0 bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 h-[calc(100vh-5.5rem)] sticky top-20'
        }>
          <RollerPanel
            rollMode={rollMode}
            setRollMode={setRollMode}
            rollQuickDie={handleRollQuickDie}
            combatLog={activeCampaign ? campaignRolls : combatLog}
            clearLog={() => { if (!activeCampaign) setCombatLog([]); else showToast('O log da mesa é compartilhado em tempo real.', 'info'); }}
            isCampaignLog={Boolean(activeCampaign)}
            onSendChat={handleSendChatMessage}
            currentUserId={user?.uid}
            senderName={currentActorName}
            dice3dEnabled={dice3dEnabled}
            onToggleDice3d={() => setDice3dEnabled((prev) => !prev)}
          />
        </aside>
        )}
      </div>

      {/* GAVETA MOBILE DO ROLADOR */}
      {mobileRollerOpen && (
        <div className="fixed inset-0 z-[55] lg:hidden bg-black/70 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-sm bg-[#070b14] border-l border-cyan-500/30 p-4 flex flex-col h-full">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-cyan-400">Rolador & Log</span>
              <button onClick={() => setMobileRollerOpen(false)} className="p-1.5 rounded-lg bg-slate-800"><X className="w-4 h-4" /></button>
            </div>
            <RollerPanel
              rollMode={rollMode}
              setRollMode={setRollMode}
              rollQuickDie={handleRollQuickDie}
              combatLog={activeCampaign ? campaignRolls : combatLog}
              clearLog={() => { if (!activeCampaign) setCombatLog([]); else showToast('O log da mesa é compartilhado em tempo real.', 'info'); }}
              isCampaignLog={Boolean(activeCampaign)}
              onSendChat={handleSendChatMessage}
              currentUserId={user?.uid}
              senderName={currentActorName}
              dice3dEnabled={dice3dEnabled}
              onToggleDice3d={() => setDice3dEnabled((prev) => !prev)}
            />
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL: CENTRAL DE SINCRONIZAÇÃO (9 CATÁLOGOS AO VIVO)              */}
      {/* ================================================================== */}
      {syncModalOpen && (
        <div className="fixed inset-0 z-[55] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-emerald-300 flex items-center gap-2">
                  <Database className="w-5 h-5" /> Central de Sincronização (Google Sheets)
                </h2>
                <p className="text-[11px] text-slate-400">
                  {lastSyncTime ? `Última sincronização às ${lastSyncTime}` : 'Aguardando sincronização...'}
                </p>
              </div>
              <button onClick={() => setSyncModalOpen(false)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 overflow-y-auto pr-1">
              {[
                { key: 'digimons', label: 'Digimons' },
                { key: 'poderes', label: 'Poderes' },
                { key: 'itens', label: 'Itens' },
                { key: 'arquetipos', label: 'Arquétipos' },
                { key: 'passivas', label: 'Passivas' },
                { key: 'condicoes', label: 'Condições' },
                { key: 'armor', label: 'Armor' },
                { key: 'jogress', label: 'Jogress' },
                { key: 'burst', label: 'Burst Mode' }
              ].map((cat) => {
                const info = catalogs[cat.key];
                return (
                  <div key={cat.key} className={`p-3 rounded-xl border ${info.live ? 'bg-emerald-950/30 border-emerald-500/40' : 'bg-amber-950/20 border-amber-500/30'}`}>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">{cat.label}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${info.live ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                        {info.live ? 'Ao Vivo' : 'Base Local'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">{info.items.length} registros</div>
                  </div>
                );
              })}
            </div>

            {/* Adicionar Link CSV Extra ou Importar Arquivo CSV */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <label className="text-xs font-bold text-cyan-300">Adicionar Link CSV Extra (opcional)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="https://docs.google.com/.../pub?...&output=csv"
                  value={newCsvUrlInput}
                  onChange={(e) => setNewCsvUrlInput(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-1.5 text-xs outline-none"
                />
                <button
                  onClick={() => {
                    if (!newCsvUrlInput.trim()) return;
                    const updated = [...extraCsvUrls, newCsvUrlInput.trim()];
                    setExtraCsvUrls(updated);
                    setNewCsvUrlInput('');
                    syncAllSheets(updated);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold"
                >
                  Conectar
                </button>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() => syncAllSheets()}
                  disabled={isSyncingSheets}
                  className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncingSheets ? 'animate-spin' : ''}`} />
                  {isSyncingSheets ? 'Sincronizando...' : 'Sincronizar Tudo Agora'}
                </button>
                <button
                  onClick={() => manualCsvRef.current?.click()}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" /> Importar .CSV Manual
                </button>
                <input
                  ref={manualCsvRef}
                  type="file"
                  accept=".csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      const parsed = classifyAndParseCSV(ev.target.result);
                      if (parsed && parsed.items.length > 0) {
                        setCatalogs((prev) => ({ ...prev, [parsed.key]: { items: parsed.items, live: true } }));
                        showToast(`Aba "${parsed.key}" importada (${parsed.items.length} itens)!`, 'success');
                      } else {
                        showToast('Não foi possível classificar o CSV.', 'error');
                      }
                    };
                    reader.readAsText(f);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL: SELETOR PESQUISÁVEL DE CATÁLOGO AO VIVO                     */}
      {/* ================================================================== */}
      {catalogPicker && (
        <div className="fixed inset-0 z-[55] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-cyan-500/40 rounded-2xl max-w-2xl w-full p-5 space-y-3 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-cyan-300 uppercase">
                  Catálogo: {catalogPicker.type} ({catalogs[catalogPicker.type]?.items.length || 0})
                </h2>
                {catalogPicker.type === 'itens' && (
                  <span className="text-xs font-black px-2.5 py-0.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300">
                    Saldo: {(Number(currentSheet.inventory.bits) || 0).toLocaleString('pt-BR')} B$
                  </span>
                )}
              </div>
              <button onClick={() => setCatalogPicker(null)} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                autoFocus
                placeholder="Pesquisar por nome, elemento ou tipo..."
                value={catalogPicker.search}
                onChange={(e) => setCatalogPicker({ ...catalogPicker, search: e.target.value })}
                className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl pl-9 pr-3 py-2 text-xs outline-none"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {(catalogs[catalogPicker.type]?.items || [])
                .filter((it) => {
                  const q = normalizeText(catalogPicker.search);
                  if (!q) return true;
                  return normalizeText(it.name).includes(q) || normalizeText(it.element).includes(q) || normalizeText(it.type).includes(q) || normalizeText(it.desc).includes(q);
                })
                .map((it) => {
                  const shopQty = Math.max(1, Number(catalogQtyMap[it.id]) || 1);
                  const ownedQty = catalogPicker.type === 'itens'
                    ? (currentSheet.inventory.items || [])
                        .filter((x) => normalizeText(x.name) === normalizeText(it.name))
                        .reduce((acc, x) => acc + (Number(x.qty) || 1), 0)
                    : 0;
                  const totalCost = (Number(it.price) || 0) * shopQty;
                  return (
                    <div key={it.id} className="bg-slate-950/80 border border-slate-800 hover:border-cyan-500/40 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-white">{it.name}</span>
                          {it.type && <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">{it.type}</span>}
                          {it.element && <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300">{it.element}</span>}
                          {it.price !== undefined && <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">{it.price} B$/un • Esp {it.space}</span>}
                          {ownedQty > 0 && <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-500/30 text-cyan-200 font-bold">Na mochila: {ownedQty}x</span>}
                          {it.rawCost && <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300">{it.rawCost}</span>}
                          {it.pvt && <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">+{it.pvt} PVT</span>}
                        </div>
                        {it.desc && <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2">{it.desc}</p>}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                        {catalogPicker.type === 'itens' ? (
                          <>
                            <div className="inline-flex items-center bg-slate-900 border border-slate-700 rounded-lg overflow-hidden">
                              <button
                                type="button"
                                onClick={() => setCatalogQtyMap((p) => ({ ...p, [it.id]: Math.max(1, (Number(p[it.id]) || 1) - 1) }))}
                                className="px-2 py-1 text-xs font-black text-slate-300 hover:bg-slate-800"
                              >
                                -
                              </button>
                              <input
                                type="number"
                                min={1}
                                value={shopQty}
                                onChange={(e) => setCatalogQtyMap((p) => ({ ...p, [it.id]: Math.max(1, Math.floor(Number(e.target.value) || 1)) }))}
                                className="w-9 bg-transparent text-center text-xs font-black text-white outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => setCatalogQtyMap((p) => ({ ...p, [it.id]: (Number(p[it.id]) || 1) + 1 }))}
                                className="px-2 py-1 text-xs font-black text-slate-300 hover:bg-slate-800"
                              >
                                +
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSelectFromCatalog(it, 'buy', shopQty)}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold"
                            >
                              Comprar{shopQty > 1 ? ` (${totalCost.toLocaleString('pt-BR')} B$)` : ''}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSelectFromCatalog(it, 'free', shopQty)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold"
                            >
                              Grátis
                            </button>
                          </>
                        ) : (
                          <button type="button" onClick={() => handleSelectFromCatalog(it)} className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold">
                            Selecionar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: MINHAS FICHAS */}
      {sheetsModalOpen && (
        <div className="fixed inset-0 z-[55] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-cyan-500/30 rounded-2xl max-w-lg w-full p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-cyan-300">Minhas Fichas ({sheets.length})</h2>
              <button onClick={() => setSheetsModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="flex gap-2">
              <button onClick={() => { addNewSheet(createBlankSheet(`Domador ${sheets.length + 1}`)); setSheetsModalOpen(false); }} className="flex-1 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold">+ Nova Ficha Limpa</button>
              <button onClick={() => { addNewSheet(createExampleSheet()); setSheetsModalOpen(false); }} className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-200 text-xs font-bold">Exemplo (Agumon)</button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {sheets.map((sh) => (
                <div key={sh.id} className={`p-3 rounded-xl border flex items-center justify-between ${sh.id === currentSheet.id ? 'bg-cyan-950/50 border-cyan-400' : 'bg-slate-950 border-slate-800'}`}>
                  <button onClick={() => { setActiveSheetId(sh.id); setSheetsModalOpen(false); }} className="text-left flex-1">
                    <div className="text-sm font-bold text-white">{sh.tamer.name}</div>
                    <div className="text-[11px] text-slate-400">Nv {sh.tamer.level}</div>
                  </button>
                  {sheets.length > 1 && (
                    <button onClick={() => setConfirmModal({
                      title: 'Excluir Ficha',
                      message: `Excluir "${sh.tamer.name}" permanentemente?`,
                      onConfirm: () => {
                        setSheets((p) => { const n = p.filter((x) => x.id !== sh.id); if (activeSheetId === sh.id) setActiveSheetId(n[0]?.id); return n; });
                        if (user && db) deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'sheets', sh.id));
                        setConfirmModal(null);
                      }
                    })} className="p-1.5 text-rose-400 hover:bg-rose-950 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: SELETOR DE VANTAGEM / DESVANTAGEM ANTES DE ROLAR DANO */}
      {damageRollModal && (
        <DamageRollModal
          atk={damageRollModal.atk}
          selectedMod={damageRollModal.selectedMod}
          onChangeMod={(mod) => setDamageRollModal((prev) => (prev ? { ...prev, selectedMod: mod } : null))}
          digimonType={digiStats.activeForm.type}
          digimonElement={digiStats.activeForm.element}
          attrBonus={Number(digiStats.eff[damageRollModal.atk.attr]) || 0}
          ruinBonus={digimon.mode === 'burst' && digimon.burst.ruinMode ? 2 : 0}
          pvinCurrent={Number(tamer.pvinCurrent) || 0}
          onConfirm={() => executeRollAttackDamage(damageRollModal.atk, damageRollModal.selectedMod)}
          onClose={() => setDamageRollModal(null)}
        />
      )}

      {/* MODAL DE CONFIRMAÇÃO */}
      {confirmModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl max-w-sm w-full p-5 space-y-4">
            <h3 className="text-base font-bold text-rose-300">{confirmModal.title}</h3>
            <p className="text-xs text-slate-300">{confirmModal.message}</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setConfirmModal(null)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-bold">Cancelar</button>
              <button onClick={confirmModal.onConfirm} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold">Confirmar</button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CENTRAL DE MESAS & AVENTURAS */}
      {campaignsModalOpen && (
        <CampaignsModal
          user={user}
          campaigns={campaigns}
          activeCampaignId={activeCampaignId}
          onClose={() => setCampaignsModalOpen(false)}
          onOpenLogin={() => { setCampaignsModalOpen(false); setAuthModalOpen(true); }}
          onCreateCampaign={handleCreateCampaign}
          onJoinCampaign={handleJoinCampaign}
          onOpenCampaign={(campId) => {
            setActiveCampaignId(campId);
            setCampaignView('dashboard');
            setCampaignsModalOpen(false);
          }}
          onCopyCode={handleCopyInviteCode}
          onLeaveOrDelete={handleLeaveOrDeleteCampaign}
          showToast={showToast}
        />
      )}

      {/* MODAL DE LOGIN (QUANDO ACESSADO PELO MODO LOCAL) */}
      {authModalOpen && !user && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="relative w-full max-w-md">
            <button
              onClick={() => setAuthModalOpen(false)}
              className="absolute top-3 right-3 z-10 p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
            <AuthScreen
              isModal
              onContinueLocal={() => setAuthModalOpen(false)}
              onAuthSuccess={(msg) => {
                setAuthModalOpen(false);
                showToast(msg, 'success');
              }}
            />
          </div>
        </div>
      )}

      {/* MODAL DA CONTA LOGADA */}
      {accountModalOpen && user && (
        <div className="fixed inset-0 z-[55] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-cyan-500/40 rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-cyan-300 flex items-center gap-2">
                <Cloud className="w-4 h-4 text-emerald-400" /> Conta do Domador
              </h3>
              <button onClick={() => setAccountModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 flex items-center gap-3">
              {user.photoURL ? (
                <img src={user.photoURL} alt="Perfil" className="w-11 h-11 rounded-full border border-cyan-500/40 object-cover" />
              ) : (
                <div className="w-11 h-11 rounded-full bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-300 font-black text-lg">
                  {(user.displayName || user.email || 'D')[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-bold text-white truncate">{user.displayName || 'Domador'}</div>
                <div className="text-xs text-slate-400 truncate">{user.email || 'Conta sincronizada'}</div>
                <div className="text-[10px] text-emerald-400 mt-0.5 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" /> Suas fichas acompanham você no PC e celular
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  if (currentSheet && db) {
                    setSyncStatus('saving');
                    setDoc(
                      doc(db, 'artifacts', appId, 'users', user.uid, 'sheets', currentSheet.id),
                      sanitizeForFirestore({ ...currentSheet, updatedAt: Date.now() })
                    )
                      .then(() => {
                        setSyncStatus('saved');
                        showToast('Ficha sincronizada na nuvem!', 'success');
                      })
                      .catch(() => {
                        setSyncStatus('error');
                        showToast('Erro ao sincronizar. Verifique as Regras do Firestore.', 'error');
                      });
                  }
                }}
                className="w-full py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-200 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Forçar Sincronização Agora
              </button>
              <button
                onClick={handleLogout}
                className="w-full py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" /> Sair da Conta
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SUBCOMPONENTE: ROLADOR DE DADOS & LOG DE COMBATE
// ============================================================================
function RollerPanel({
  rollMode, setRollMode, rollQuickDie, combatLog, clearLog,
  isCampaignLog = false, onSendChat, currentUserId, senderName,
  dice3dEnabled = true, onToggleDice3d
}) {
  const [chatInput, setChatInput] = useState('');

  const submitChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !onSendChat) return;
    onSendChat(chatInput);
    setChatInput('');
  };

  return (
    <div className="flex flex-col h-full space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold uppercase text-cyan-400 flex items-center gap-2">
          <Dices className="w-4 h-4 text-orange-400" />
          <span>{isCampaignLog ? 'Rolador & Chat' : 'Rolador Digital'}</span>
        </h2>
        <div className="flex items-center gap-1.5">
          {onToggleDice3d && (
            <button
              type="button"
              onClick={onToggleDice3d}
              title={dice3dEnabled ? 'Desativar animação de dados 3D' : 'Ativar animação de dados 3D'}
              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border transition ${
                dice3dEnabled
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 shadow-sm shadow-cyan-500/20'
                  : 'bg-slate-950 border-slate-700 text-slate-500 hover:text-slate-300'
              }`}
            >
              3D {dice3dEnabled ? 'ON' : 'OFF'}
            </button>
          )}
          {isCampaignLog ? (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/40 text-purple-200">
              Ao Vivo
            </span>
          ) : (
            <button onClick={clearLog} className="text-[11px] text-slate-400 hover:text-rose-400">Limpar</button>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {[
          { id: 'normal', label: 'Normal (1d)' },
          { id: 'adv', label: 'Vantagem (2d)' },
          { id: 'dis', label: 'Desvantagem (2d)' },
          { id: 'abs', label: 'Sobrecarga (3d)' }
        ].map((m) => (
          <button key={m.id} onClick={() => setRollMode(m.id)} className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border ${rollMode === m.id ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200' : 'bg-slate-950 border-slate-800 text-slate-400'}`}>
            {m.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-6 gap-1">
        {[4, 6, 8, 10, 12, 20].map((d) => (
          <button key={d} onClick={() => rollQuickDie(d)} className="py-1.5 rounded-lg bg-slate-950 hover:bg-orange-500/20 border border-slate-800 text-xs font-mono font-bold text-slate-300 hover:text-orange-300">
            d{d}
          </button>
        ))}
      </div>
      {isCampaignLog && (
        <form onSubmit={submitChat} className="space-y-1">
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              maxLength={400}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Falar como ${senderName || 'Domador'}...`}
              className="flex-1 min-w-0 bg-slate-950 border border-purple-500/40 focus:border-cyan-400 rounded-xl px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 outline-none"
            />
            <button
              type="submit"
              disabled={!chatInput.trim()}
              title="Enviar mensagem (Enter)"
              className="p-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-40 text-white transition shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>
      )}
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {combatLog.length === 0 && isCampaignLog && (
          <div className="text-center text-xs text-slate-500 py-8 px-3">
            Nenhuma rolagem ou mensagem nesta mesa ainda. Tudo o que o Mestre e os jogadores rolarem ou enviarem aparecerá aqui ao vivo!
          </div>
        )}
        {combatLog.map((item) => {
          if (item.type === 'chat') {
            const isMine = Boolean(currentUserId && item.userId === currentUserId);
            const isGmMsg = Boolean(item.isGM);
            return (
              <div
                key={item.id}
                className={`p-2.5 rounded-xl border text-xs ${
                  isGmMsg
                    ? 'bg-amber-950/35 border-amber-500/40'
                    : isMine
                      ? 'bg-cyan-950/35 border-cyan-500/35'
                      : 'bg-purple-950/30 border-purple-500/30'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <MessageSquare className={`w-3 h-3 shrink-0 ${isGmMsg ? 'text-amber-400' : isMine ? 'text-cyan-400' : 'text-purple-400'}`} />
                    <span className={`font-bold truncate ${isGmMsg ? 'text-amber-300' : isMine ? 'text-cyan-200' : 'text-purple-200'}`}>
                      {item.actorName || item.title}
                    </span>
                    {isGmMsg && (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                        MESTRE
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-slate-500 shrink-0">{item.time}</span>
                </div>
                <p className="text-xs text-slate-200 mt-1 whitespace-pre-wrap break-words leading-relaxed">
                  {item.detail}
                </p>
              </div>
            );
          }

          return (
            <div key={item.id} className={`p-2.5 rounded-xl border text-xs ${
              item.type === 'crit' ? 'bg-cyan-950/60 border-cyan-400' :
              item.type === 'fail' ? 'bg-rose-950/60 border-rose-500' :
              item.type === 'evo' ? 'bg-orange-950/50 border-orange-400' :
              item.type === 'damage' ? 'bg-amber-950/40 border-amber-500/40' :
              'bg-slate-950/80 border-slate-800'
            }`}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-white truncate">{item.title}</span>
                <span className="text-[10px] text-slate-500 shrink-0">{item.time}</span>
              </div>
              {item.actorName && (
                <div className="text-[10px] font-semibold text-purple-300 mt-0.5">{item.actorName}</div>
              )}
              {item.total !== undefined && (
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xl font-black text-cyan-300">{item.total}</span>
                  {item.type === 'crit' && <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-cyan-500 text-slate-950">CRÍTICO!</span>}
                  {item.type === 'fail' && <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-rose-500 text-white">FALHA!</span>}
                </div>
              )}
              <p className="text-[11px] text-slate-400 mt-1">{item.detail}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// SUBCOMPONENTE: PAINEL DE CONDIÇÕES AO VIVO (ATIVAS + CONSULTA DE EFEITOS)
// ============================================================================
function ConditionsSection({ title, activeConditions, allConditions, isLive, onToggle }) {
  const [showGuide, setShowGuide] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const findConditionObj = (name) =>
    allConditions.find((c) => normalizeText(c.name) === normalizeText(name));

  const filteredGuide = useMemo(() => {
    const q = normalizeText(searchTerm);
    if (!q) return allConditions;
    return allConditions.filter(
      (c) => normalizeText(c.name).includes(q) || normalizeText(c.desc).includes(q)
    );
  }, [allConditions, searchTerm]);

  return (
    <section className="bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-xs font-bold uppercase text-slate-300 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-rose-400" /> {title}
          </h2>
          <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
            isLive ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
          }`}>
            {isLive ? 'Ao Vivo' : 'Local'}
          </span>
          {activeConditions.length > 0 && (
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
              {activeConditions.length} ativa{activeConditions.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setShowGuide((prev) => !prev)}
          className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold flex items-center gap-1 transition"
        >
          <Info className="w-3.5 h-3.5" />
          <span>{showGuide ? 'Ocultar Regras' : 'Consultar Efeitos'}</span>
        </button>
      </div>

      {/* Botões rápidos para marcar/desmarcar condições */}
      <div className="flex flex-wrap gap-1.5">
        {allConditions.map((c) => {
          const active = activeConditions.includes(c.name);
          return (
            <button
              key={c.id}
              type="button"
              title={c.desc}
              onClick={() => onToggle(c.name)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold border transition ${
                active
                  ? 'bg-rose-500/25 border-rose-400 text-rose-200 shadow-sm shadow-rose-500/20'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      {/* Efeitos completos das condições ativas */}
      {activeConditions.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-slate-800">
          {activeConditions.map((condName) => {
            const condObj = findConditionObj(condName);
            return (
              <div
                key={condName}
                className="bg-rose-950/35 border border-rose-500/35 rounded-xl px-3 py-2 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="text-xs font-bold text-rose-300">{condName}</span>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
                    {condObj?.desc || 'Condição ativa na ficha.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggle(condName)}
                  title="Remover condição"
                  className="p-1 text-rose-400 hover:text-white hover:bg-rose-900/60 rounded-lg shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Guia consultável de todas as condições do catálogo */}
      {showGuide && (
        <div className="pt-2 border-t border-slate-800 space-y-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
            <input
              type="text"
              placeholder="Filtrar condição ou efeito..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl pl-8 pr-3 py-1.5 text-xs outline-none"
            />
          </div>
          <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
            {filteredGuide.map((c) => {
              const active = activeConditions.includes(c.name);
              return (
                <div
                  key={c.id}
                  className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-cyan-200">{c.name}</span>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">{c.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggle(c.name)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold shrink-0 ${
                      active
                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                        : 'bg-slate-800 hover:bg-cyan-600 text-slate-200 hover:text-white'
                    }`}
                  >
                    {active ? 'Remover' : 'Ativar'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

// ============================================================================
// SUBCOMPONENTE: MODAL DE ROLAGEM DE DANO (SELETOR DE VANTAGEM / DESVANTAGEM)
// ============================================================================
function DamageRollModal({
  atk, selectedMod, onChangeMod, digimonType, digimonElement,
  attrBonus, ruinBonus, pvinCurrent, onConfirm, onClose
}) {
  const atkElem = atk.element || digimonElement || 'Neutro';
  const canonicalElem = matchCanonicalElement(atkElem) || atkElem || 'Neutro';
  const isNeutralAttack = canonicalElem === 'Neutro';
  const cost = Number(atk.pvin) || 0;
  const insufficientPvin = cost > 0 && pvinCurrent < cost;
  const basePreview = previewDamageRoll(atk.dice, 0, attrBonus);
  const selectedPreview = previewDamageRoll(atk.dice, selectedMod + ruinBonus, attrBonus);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const toneClasses = (tone, active) => {
    if (!active) {
      return 'bg-slate-950/75 border-slate-800 hover:border-slate-600 text-slate-300';
    }
    if (tone === 'emerald') return 'bg-emerald-950/70 border-emerald-400 text-emerald-100 shadow-lg shadow-emerald-500/20 ring-1 ring-emerald-400/50';
    if (tone === 'cyan') return 'bg-cyan-950/70 border-cyan-400 text-cyan-100 shadow-lg shadow-cyan-500/20 ring-1 ring-cyan-400/50';
    if (tone === 'amber') return 'bg-amber-950/65 border-amber-400 text-amber-100 shadow-lg shadow-amber-500/20 ring-1 ring-amber-400/50';
    if (tone === 'rose') return 'bg-rose-950/70 border-rose-400 text-rose-100 shadow-lg shadow-rose-500/20 ring-1 ring-rose-400/50';
    return 'bg-slate-800/95 border-cyan-400/80 text-white shadow-lg shadow-cyan-500/15 ring-1 ring-cyan-400/40';
  };

  const badgeTone = (tone) => {
    if (tone === 'emerald') return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    if (tone === 'cyan') return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
    if (tone === 'amber') return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    if (tone === 'rose') return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
    return 'bg-slate-800 text-slate-300 border-slate-700';
  };

  return (
    <div className="fixed inset-0 z-[65] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-orange-500/40 rounded-2xl max-w-lg w-full p-5 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <Swords className="w-4 h-4 text-orange-400 shrink-0" />
              <h2 className="text-base font-black text-white truncate">{atk.name}</h2>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap mt-1.5 text-[11px]">
              <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono font-bold">
                Base: {basePreview.hasDice ? basePreview.formula : (atk.dice || 'Efeito')}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 font-semibold">
                Tipo: {digimonType || 'Livre'}
              </span>
              <span className="px-2 py-0.5 rounded bg-orange-500/15 text-orange-300 font-semibold">
                Elem: {ELEMENT_DISPLAY_NAMES[canonicalElem] || atkElem}
              </span>
              {cost > 0 && (
                <span className={`px-2 py-0.5 rounded font-bold ${insufficientPvin ? 'bg-rose-500/25 text-rose-300 border border-rose-500/40' : 'bg-sky-500/15 text-sky-300'}`}>
                  Custo: {cost} PVin
                </span>
              )}
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        {insufficientPvin && (
          <div className="p-2.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>PVin insuficiente! Você tem <strong>{pvinCurrent}</strong> e precisa de <strong>{cost} PVin</strong>.</span>
          </div>
        )}

        {!basePreview.hasDice ? (
          <div className="bg-slate-950/80 border border-cyan-500/30 rounded-xl p-4 space-y-2 text-xs text-slate-300">
            <p className="font-bold text-cyan-300">Habilidade de Efeito (Sem Rolagem de Dano)</p>
            <p>Esta habilidade não possui dados de dano ({atk.dice || 'efeito'}). Modificadores de vantagem e desvantagem não se aplicam.</p>
            {atk.desc && <p className="text-slate-400 pt-1 border-t border-slate-800">{atk.desc}</p>}
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-300">
                Selecione a Vantagem / Desvantagem
              </span>
              {ruinBonus > 0 && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200">
                  Modo Ruína: +2 dados
                </span>
              )}
            </div>

            {isNeutralAttack && (
              <div className="px-3 py-2 rounded-xl bg-slate-950/90 border border-slate-800 text-[11px] text-slate-400 flex items-center gap-2">
                <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>Golpe físico/neutro: afinidade elemental não se aplica (considere apenas vantagem/desvantagem de <strong>Tipo</strong>).</span>
              </div>
            )}

            <div className="space-y-1.5">
              {DAMAGE_ADV_OPTIONS.map((opt) => {
                const active = selectedMod === opt.mod;
                const optPreview = previewDamageRoll(atk.dice, opt.mod + ruinBonus, attrBonus);
                return (
                  <button
                    key={opt.mod}
                    type="button"
                    onClick={() => onChangeMod(opt.mod)}
                    className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition flex items-center justify-between gap-3 ${toneClasses(opt.tone, active)}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-black">{opt.label}</span>
                        <span className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border ${badgeTone(opt.tone)}`}>
                          {opt.short}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-xs sm:text-sm font-mono font-black ${
                        optPreview.isMinDamage ? 'text-amber-300' : active ? 'text-white' : 'text-cyan-300'
                      }`}>
                        {optPreview.isMinDamage ? `${optPreview.fixedDmg} fixo` : optPreview.formula}
                      </div>
                      {optPreview.isMinDamage && (
                        <span className="text-[9px] uppercase font-bold text-amber-400/90 block">Raspão (0 dados)</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-slate-400 bg-slate-950/70 border border-slate-800 rounded-xl px-3 py-2 leading-relaxed">
              <strong className="text-slate-200">Regra do Dano Mínimo:</strong> se a quantidade de dados chegar a 0 ou menos, nenhum dado é rolado e o golpe causa apenas o bônus fixo de atributo (mínimo 1).
            </p>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={insufficientPvin}
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:from-orange-500 hover:to-amber-400 disabled:opacity-40 text-white text-xs sm:text-sm font-black flex items-center gap-1.5 shadow-lg shadow-orange-950/50"
          >
            <Dices className="w-4 h-4" />
            {!basePreview.hasDice
              ? 'Usar Habilidade'
              : selectedPreview.isMinDamage
                ? `Aplicar Dano Fixo (${selectedPreview.fixedDmg})`
                : `Rolar Dano (${selectedPreview.formula})`}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SUBCOMPONENTE: PAINEL DINÂMICO DE VANTAGENS & FRAQUEZAS (TIPO E ELEMENTO)
// ============================================================================
function AdvantagesSection({ digimonName, type, element, element2 }) {
  const [showFullTable, setShowFullTable] = useState(false);
  const [elemFilter, setElemFilter] = useState('all'); // 'all' | 'elem1' | 'elem2'

  const canonicalType = DIGIMON_TYPES.includes(type) ? type : 'Livre';
  const canonicalEl1 = matchCanonicalElement(element) || 'Neutro';
  const canonicalEl2 = matchCanonicalElement(element2) || '';
  const hasDualElem = Boolean(canonicalEl2 && canonicalEl2 !== canonicalEl1 && canonicalEl2 !== 'Neutro');

  useEffect(() => {
    if (!hasDualElem && elemFilter !== 'all') setElemFilter('all');
  }, [hasDualElem, elemFilter]);

  const activeElements = useMemo(() => {
    if (elemFilter === 'elem1') return canonicalEl1 !== 'Neutro' ? [canonicalEl1] : [];
    if (elemFilter === 'elem2' && hasDualElem) return [canonicalEl2];
    return [canonicalEl1, hasDualElem ? canonicalEl2 : ''].filter((el) => el && el !== 'Neutro');
  }, [canonicalEl1, canonicalEl2, hasDualElem, elemFilter]);

  const typeInfo = TYPE_CHART[canonicalType] || TYPE_CHART.Livre;

  const getElementRelation = (targetEl) => {
    if (activeElements.length === 0) return { status: 'neutral', strongFrom: [], weakFrom: [] };
    const strongFrom = [];
    const weakFrom = [];
    activeElements.forEach((srcEl) => {
      const ch = ELEMENT_CHART[srcEl];
      if (!ch) return;
      if (ch.strong.includes(targetEl)) strongFrom.push(srcEl);
      if (ch.weak.includes(targetEl)) weakFrom.push(srcEl);
    });
    if (strongFrom.length > 0 && weakFrom.length === 0) return { status: 'strong', strongFrom, weakFrom };
    if (weakFrom.length > 0 && strongFrom.length === 0) return { status: 'weak', strongFrom, weakFrom };
    if (strongFrom.length > 0 && weakFrom.length > 0) return { status: 'mixed', strongFrom, weakFrom };
    return { status: 'neutral', strongFrom, weakFrom };
  };

  return (
    <section className="bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-xs sm:text-sm font-bold uppercase text-emerald-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-emerald-400" /> Vantagens & Fraquezas ({digimonName || 'Digimon'})
          </h2>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300">
            Tipo: {canonicalType}
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-orange-500/15 border border-orange-500/30 text-orange-300">
            Elem: {ELEMENT_DISPLAY_NAMES[canonicalEl1] || canonicalEl1}
            {hasDualElem ? ` / ${ELEMENT_DISPLAY_NAMES[canonicalEl2] || canonicalEl2}` : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowFullTable((prev) => !prev)}
          className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold flex items-center gap-1 transition"
        >
          <Info className="w-3.5 h-3.5" />
          <span>{showFullTable ? 'Ocultar Regras & Tabela' : 'Consultar Regras & Tabela'}</span>
        </button>
      </div>

      {/* Legenda rápida */}
      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow shadow-emerald-400/60" />
          <strong className="text-emerald-300">Vantagem (+1 dado)</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
          <strong className="text-rose-300">Desvantagem (-1 dado)</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
          <span>Neutro (cinza — 0 dados)</span>
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* BLOCO 1: TRIÂNGULO DE TIPO */}
        <div className="lg:col-span-5 bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase text-cyan-300">Relação de Tipo</span>
            <span className="text-[10px] text-slate-500">Vacina &gt; Vírus &gt; Data &gt; Vacina</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {DIGIMON_TYPES.map((t) => {
              const isOwn = t === canonicalType;
              const isStrong = typeInfo.strong.includes(t);
              const isWeak = typeInfo.weak.includes(t);

              let cardClass = 'bg-slate-950/50 border-slate-800/80 text-slate-500 opacity-50';
              if (isStrong) {
                cardClass = 'bg-emerald-500/20 border-emerald-400 text-emerald-100 shadow-md shadow-emerald-500/15 opacity-100';
              } else if (isWeak) {
                cardClass = 'bg-rose-500/15 border-rose-500/50 text-rose-200 opacity-100';
              } else if (isOwn) {
                cardClass = 'bg-cyan-950/50 border-cyan-500/50 text-cyan-200 opacity-95';
              }

              return (
                <div key={t} className={`rounded-xl border px-3 py-2 transition ${cardClass}`}>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-black">{t === 'Livre' ? 'Livre / Desc.' : t}</span>
                    {isOwn && (
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-cyan-500/25 text-cyan-200 border border-cyan-400/40">
                        SEU
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[10px] font-bold">
                    {isStrong && <span className="text-emerald-300">+1 dado (VANTAGEM)</span>}
                    {isWeak && <span className="text-rose-300">-1 dado (DESVANTAGEM)</span>}
                    {!isStrong && !isWeak && <span className="text-slate-500">Neutro (0)</span>}
                  </div>
                </div>
              );
            })}
          </div>
          {canonicalType === 'Livre' && (
            <p className="text-[11px] text-slate-400">
              Tipo <strong>Livre / Desconhecido</strong> é sempre neutro (0) contra todos os tipos.
            </p>
          )}
        </div>

        {/* BLOCO 2: AFINIDADE ELEMENTAL */}
        <div className="lg:col-span-7 bg-slate-950/70 border border-slate-800 rounded-xl p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase text-orange-300">Afinidade Elemental</span>
            {hasDualElem ? (
              <div className="inline-flex bg-slate-900 p-0.5 rounded-lg border border-slate-800 text-[10px] font-bold">
                {[
                  { id: 'all', label: 'Ambos' },
                  { id: 'elem1', label: canonicalEl1 },
                  { id: 'elem2', label: canonicalEl2 }
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setElemFilter(opt.id)}
                    className={`px-2 py-0.5 rounded-md transition ${
                      elemFilter === opt.id ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-[10px] text-slate-500">
                {activeElements.length === 0 ? 'Neutro (Físico Puro)' : `Destacando para ${ELEMENT_DISPLAY_NAMES[canonicalEl1]}`}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {COMBAT_ELEMENTS.map((el) => {
              const rel = getElementRelation(el);
              const isOwn = el === canonicalEl1 || (hasDualElem && el === canonicalEl2);

              let cardClass = 'bg-slate-950/50 border-slate-800/80 text-slate-500 opacity-45';
              if (rel.status === 'strong') {
                cardClass = 'bg-emerald-500/20 border-emerald-400 text-emerald-100 shadow-md shadow-emerald-500/20 opacity-100';
              } else if (rel.status === 'weak') {
                cardClass = 'bg-rose-500/15 border-rose-500/50 text-rose-200 opacity-100';
              } else if (rel.status === 'mixed') {
                cardClass = 'bg-amber-500/15 border-amber-400/60 text-amber-200 opacity-100';
              } else if (isOwn) {
                cardClass = 'bg-cyan-950/45 border-cyan-500/45 text-cyan-200 opacity-90';
              }

              return (
                <div key={el} className={`rounded-xl border px-2.5 py-2 transition flex flex-col justify-between ${cardClass}`}>
                  <div className="flex items-start justify-between gap-1">
                    <span className="text-[11px] font-black leading-tight">
                      {ELEMENT_DISPLAY_NAMES[el]}
                    </span>
                    {isOwn && (
                      <span className="text-[8px] font-black px-1 py-0.5 rounded bg-cyan-500/25 text-cyan-200 border border-cyan-400/40 shrink-0">
                        SEU
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 text-[10px] font-bold">
                    {rel.status === 'strong' && <span className="text-emerald-300">+1d VANTAGEM</span>}
                    {rel.status === 'weak' && <span className="text-rose-300">-1d DESVANT.</span>}
                    {rel.status === 'mixed' && <span className="text-amber-300">MISTO (±1d)</span>}
                    {rel.status === 'neutral' && <span className="text-slate-500">Neutro</span>}
                  </div>
                </div>
              );
            })}
          </div>

          {activeElements.length === 0 && (
            <p className="text-[11px] text-slate-400">
              Elemento <strong>Neutro (Físico)</strong> não tem vantagem nem desvantagem elemental — selecione um Elemento na ficha acima para acender automaticamente as vantagens!
            </p>
          )}
        </div>
      </div>

      {/* GUIA COMPLETO DE REGRAS & TABELA DE CONSULTA (EXPANDÍVEL) */}
      {showFullTable && (
        <div className="pt-3 border-t border-slate-800 space-y-4">
          {/* Explicação da Regra de Dados Extras e Subtraídos */}
          <div className="bg-slate-950/90 border border-cyan-500/25 rounded-xl p-3 space-y-2 text-xs text-slate-300">
            <h3 className="text-xs font-bold uppercase text-cyan-300">
              Regra dos Dados Extras e Subtraídos (Tipo + Elemento)
            </h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Vantagens e desvantagens não multiplicam dano: cada relação altera apenas a quantidade de dados rolados (+1 dado ou -1 dado), mantendo o mesmo dado da habilidade e o bônus fixo de atributo inalterado.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5 pt-1">
              {DAMAGE_ADV_OPTIONS.map((o) => (
                <div key={o.mod} className="bg-slate-900/90 border border-slate-800 rounded-lg p-2 text-center">
                  <div className={`text-[11px] font-black ${
                    o.mod === 2 ? 'text-emerald-300' :
                    o.mod === 1 ? 'text-cyan-300' :
                    o.mod === -1 ? 'text-amber-300' :
                    o.mod === -2 ? 'text-rose-300' : 'text-slate-300'
                  }`}>
                    {o.label}
                  </div>
                  <div className="text-xs font-mono font-bold text-white mt-0.5">{o.short}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5 leading-tight">{o.desc}</div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-amber-200/90 pt-1">
              <strong>Dano Mínimo (Raspão):</strong> se <code>dadosBase + modificador &lt;= 0</code>, nenhum dado é rolado e o ataque causa apenas o bônus fixo de atributo (mínimo <strong>1</strong>). Ataques físicos puros são <strong>Neutros</strong> no elemento.
            </p>
          </div>

          {/* Tabela Completa de Elementos */}
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-950 text-[10px] uppercase text-slate-400 border-b border-slate-800">
                  <th className="py-2 px-3">Elemento do Ataque</th>
                  <th className="py-2 px-3 text-emerald-400">Vantagem (+1 dado) contra</th>
                  <th className="py-2 px-3 text-rose-400">Desvantagem (-1 dado) contra</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {COMBAT_ELEMENTS.map((el) => {
                  const row = ELEMENT_CHART[el];
                  const isSelected = activeElements.includes(el);
                  return (
                    <tr
                      key={el}
                      className={
                        isSelected
                          ? 'bg-cyan-950/45 text-white font-semibold'
                          : 'bg-slate-950/40 text-slate-500'
                      }
                    >
                      <td className="py-2 px-3 font-bold">
                        <span className={isSelected ? 'text-cyan-300' : 'text-slate-400'}>
                          {ELEMENT_DISPLAY_NAMES[el]}
                        </span>
                        {isSelected && (
                          <span className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/25 text-cyan-200 font-black">
                            SEU
                          </span>
                        )}
                      </td>
                      <td className={`py-2 px-3 ${isSelected ? 'text-emerald-300 font-bold' : 'text-slate-500'}`}>
                        {row.strong.map((x) => ELEMENT_DISPLAY_NAMES[x]).join(', ')}
                      </td>
                      <td className={`py-2 px-3 ${isSelected ? 'text-rose-300 font-bold' : 'text-slate-500'}`}>
                        {row.weak.map((x) => ELEMENT_DISPLAY_NAMES[x]).join(', ')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

// ============================================================================
// SUBCOMPONENTE: TELA DE LOGIN, CADASTRO E RECUPERAÇÃO DE SENHA (FIREBASE)
// ============================================================================
function AuthScreen({ isModal = false, onContinueLocal, onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'reset'
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleGoogleLogin = async () => {
    if (!auth) {
      setErrorMsg('Firebase indisponível neste ambiente.');
      return;
    }
    setErrorMsg('');
    setInfoMsg('');
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const res = await signInWithPopup(auth, provider);
      onAuthSuccess?.(`Bem-vindo(a), ${res.user.displayName || 'Domador'}! Fichas sincronizadas.`);
    } catch (err) {
      setErrorMsg(translateAuthError(err?.code));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!auth) {
      setErrorMsg('Firebase indisponível neste ambiente.');
      return;
    }
    setErrorMsg('');
    setInfoMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Digite seu e-mail.');
      return;
    }

    if (mode !== 'reset' && password.length < 6) {
      setErrorMsg('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await signInWithEmailAndPassword(auth, cleanEmail, password);
        onAuthSuccess?.(`Login efetuado! Bem-vindo(a), ${res.user.displayName || 'Domador'}.`);
      } else if (mode === 'register') {
        const res = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        if (displayName.trim()) {
          await updateProfile(res.user, { displayName: displayName.trim() });
        }
        onAuthSuccess?.('Conta criada com sucesso! Suas fichas serão salvas na nuvem.');
      } else {
        await sendPasswordResetEmail(auth, cleanEmail);
        setInfoMsg('E-mail de redefinição enviado! Verifique sua caixa de entrada e spam.');
      }
    } catch (err) {
      setErrorMsg(translateAuthError(err?.code));
    } finally {
      setLoading(false);
    }
  };

  const card = (
    <div className="w-full max-w-md bg-slate-900/95 border border-cyan-500/30 rounded-3xl p-6 sm:p-7 shadow-2xl shadow-cyan-950/50 space-y-5">
      {/* Cabeçalho da Marca */}
      <div className="text-center space-y-2">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-cyan-500 to-orange-500 p-[2px] shadow-lg shadow-cyan-500/20">
          <div className="w-full h-full bg-[#070b14] rounded-[14px] flex items-center justify-center">
            <Cpu className="w-7 h-7 text-cyan-400" />
          </div>
        </div>
        <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-cyan-400 via-sky-300 to-orange-400 bg-clip-text text-transparent">
          DIGIMON RPG S
        </h1>
        <p className="text-xs text-slate-400">
          Entre na sua conta para salvar suas fichas na nuvem e jogar no PC ou celular.
        </p>
      </div>

      {/* Abas Entrar / Criar Conta */}
      <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
        <button
          type="button"
          onClick={() => { setMode('login'); setErrorMsg(''); setInfoMsg(''); }}
          className={`py-2 rounded-lg text-xs font-bold transition ${
            mode === 'login' ? 'bg-cyan-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Entrar
        </button>
        <button
          type="button"
          onClick={() => { setMode('register'); setErrorMsg(''); setInfoMsg(''); }}
          className={`py-2 rounded-lg text-xs font-bold transition ${
            mode === 'register' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          Criar Conta
        </button>
      </div>

      {/* Botão Google */}
      <button
        type="button"
        disabled={loading}
        onClick={handleGoogleLogin}
        className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 font-bold text-sm flex items-center justify-center gap-2.5 transition shadow"
      >
        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3a7.17 7.17 0 0 1-10.67-3.77H1.4v3.09A12 12 0 0 0 12 24z" />
          <path fill="#FBBC05" d="M5.39 14.32a7.2 7.2 0 0 1 0-4.64V6.59H1.4a12 12 0 0 0 0 10.82l3.99-3.09z" />
          <path fill="#EA4335" d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.4 6.59l3.99 3.09A7.17 7.17 0 0 1 12 4.77z" />
        </svg>
        <span>Continuar com Google</span>
      </button>

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-slate-800" />
        <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">ou com e-mail</span>
        <div className="h-px flex-1 bg-slate-800" />
      </div>

      {/* Formulário E-mail / Senha */}
      <form onSubmit={handleSubmit} className="space-y-3">
        {mode === 'register' && (
          <div>
            <label className="text-[11px] uppercase text-slate-400 font-semibold">Apelido / Nome do Jogador</label>
            <div className="relative mt-1">
              <User className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Ex.: Tai, Mestre, Solkao..."
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl pl-9 pr-3 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <label className="text-[11px] uppercase text-slate-400 font-semibold">E-mail</label>
          <div className="relative mt-1">
            <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="seuemail@exemplo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl pl-9 pr-3 py-2 text-sm text-white outline-none"
            />
          </div>
        </div>

        {mode !== 'reset' && (
          <div>
            <div className="flex items-center justify-between">
              <label className="text-[11px] uppercase text-slate-400 font-semibold">Senha</label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => { setMode('reset'); setErrorMsg(''); setInfoMsg(''); }}
                  className="text-[11px] text-cyan-400 hover:underline"
                >
                  Esqueci minha senha
                </button>
              )}
            </div>
            <div className="relative mt-1">
              <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder="Mínimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl pl-9 pr-3 py-2 text-sm text-white outline-none"
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-rose-200 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
            <span>{infoMsg}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-orange-500 hover:from-cyan-500 hover:to-orange-400 disabled:opacity-60 text-white font-extrabold text-sm shadow-lg shadow-cyan-950/50 transition flex items-center justify-center gap-2"
        >
          {loading ? (
            <><RefreshCw className="w-4 h-4 animate-spin" /> Conectando...</>
          ) : mode === 'login' ? (
            <><LogIn className="w-4 h-4" /> Entrar no Digivice</>
          ) : mode === 'register' ? (
            <><Sparkles className="w-4 h-4" /> Criar Minha Conta</>
          ) : (
            <><Mail className="w-4 h-4" /> Enviar Link de Recuperação</>
          )}
        </button>

        {mode === 'reset' && (
          <button
            type="button"
            onClick={() => { setMode('login'); setErrorMsg(''); setInfoMsg(''); }}
            className="w-full text-center text-xs text-cyan-400 hover:underline pt-1"
          >
            Voltar para o login
          </button>
        )}
      </form>

      {/* Opção Modo Local */}
      <div className="pt-2 border-t border-slate-800 text-center">
        <button
          type="button"
          onClick={onContinueLocal}
          className="text-xs text-slate-400 hover:text-slate-200 underline underline-offset-2"
        >
          {isModal ? 'Continuar no Modo Local por enquanto' : 'Testar sem login (salvar apenas neste aparelho)'}
        </button>
      </div>
    </div>
  );

  if (isModal) return card;

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-32 -left-32 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -right-32 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl" />
      <div className="relative z-10 w-full flex justify-center">{card}</div>
    </div>
  );
}

// ============================================================================
// SUBCOMPONENTE: MODAL DE MESAS & AVENTURAS (CRIAR / ENTRAR / LISTAR)
// ============================================================================
function CampaignsModal({
  user, campaigns, activeCampaignId, onClose, onOpenLogin,
  onCreateCampaign, onJoinCampaign, onOpenCampaign, onCopyCode, onLeaveOrDelete, showToast
}) {
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newBanner, setNewBanner] = useState('');
  const [bannerUrlInput, setBannerUrlInput] = useState('');
  const [showBannerUrlBox, setShowBannerUrlBox] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState(false);
  const bannerFileRef = useRef(null);

  const gmCampaigns = campaigns.filter((c) => user && c.gmId === user.uid);
  const playerCampaigns = campaigns.filter((c) => user && c.gmId !== user.uid);

  const handleBannerFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      const dataUrl = await compressBannerImageFile(file);
      setNewBanner(dataUrl);
      setBannerUrlInput('');
      setShowBannerUrlBox(false);
    } catch {
      showToast?.('Não foi possível processar esta imagem de banner.', 'error');
    } finally {
      setUploadingBanner(false);
      e.target.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-purple-500/40 rounded-2xl max-w-2xl w-full p-5 space-y-4 shadow-2xl max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-purple-300 flex items-center gap-2">
              <Users className="w-5 h-5" /> Mesas & Aventuras
            </h2>
            <p className="text-[11px] text-slate-400">
              Crie uma campanha como Mestre ou entre com o código de convite para gerenciar fichas em grupo.
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>

        {!user ? (
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 text-center space-y-3">
            <Users className="w-10 h-10 mx-auto text-purple-400/70" />
            <h3 className="text-sm font-bold text-white">Login necessário para usar Mesas</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Entre com sua conta Google ou E-mail para criar aventuras, convidar jogadores e acompanhar fichas ao vivo.
            </p>
            <button
              onClick={onOpenLogin}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-orange-500 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <LogIn className="w-4 h-4" /> Entrar na Conta
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto space-y-4 pr-1">
            {/* Ações: Criar Mesa (Mestre) e Entrar (Jogador) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  const ok = await onCreateCampaign(newName, newDesc, newBanner);
                  if (ok) {
                    setNewName('');
                    setNewDesc('');
                    setNewBanner('');
                    setBannerUrlInput('');
                    setShowBannerUrlBox(false);
                  }
                  setBusy(false);
                }}
                className="bg-slate-950/90 border border-amber-500/30 rounded-xl p-3.5 space-y-2.5"
              >
                <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Crown className="w-4 h-4" /> Criar Nova Mesa (Mestre)
                </div>
                <input
                  type="text"
                  required
                  placeholder="Nome da Aventura (ex.: Crônicas da Rede)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                />
                <input
                  type="text"
                  placeholder="Descrição curta (opcional)"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                />

                {/* Banner opcional da Mesa */}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={uploadingBanner}
                      onClick={() => bannerFileRef.current?.click()}
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/35 text-amber-200 text-[11px] font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                      <span>{uploadingBanner ? 'Processando...' : newBanner ? 'Trocar Banner' : 'Enviar Banner'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowBannerUrlBox((p) => !p)}
                      className={`py-1.5 px-2.5 rounded-lg border text-[11px] font-bold flex items-center gap-1 transition ${
                        showBannerUrlBox
                          ? 'bg-amber-600/30 border-amber-400 text-amber-200'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                      title="Colar link de imagem (URL)"
                    >
                      <LinkIcon className="w-3.5 h-3.5" /> URL
                    </button>
                    <input
                      ref={bannerFileRef}
                      type="file"
                      accept="image/*"
                      onChange={handleBannerFileChange}
                      className="hidden"
                    />
                  </div>

                  {showBannerUrlBox && (
                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        placeholder="https://... (link direto da imagem)"
                        value={bannerUrlInput}
                        onChange={(e) => setBannerUrlInput(e.target.value)}
                        className="flex-1 min-w-0 bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-lg px-2 py-1 text-[11px] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const clean = bannerUrlInput.trim();
                          if (!isValidImageUrl(clean)) {
                            showToast?.('Cole uma URL começando com http:// ou https://', 'error');
                            return;
                          }
                          setNewBanner(clean);
                          setShowBannerUrlBox(false);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold"
                      >
                        Usar
                      </button>
                    </div>
                  )}

                  {isValidImageUrl(newBanner) && (
                    <div className="relative h-20 rounded-xl overflow-hidden border border-amber-400/50 bg-slate-950">
                      <img
                        src={newBanner}
                        alt="Prévia do banner"
                        className="w-full h-full object-cover object-center"
                      />
                      <div className="absolute inset-0 bg-gradient-to-r from-[#070b14]/90 via-[#070b14]/55 to-transparent" />
                      <div className="absolute inset-0 p-2.5 flex flex-col justify-end">
                        <span className="text-[9px] uppercase tracking-wider font-extrabold text-amber-300">Prévia do Banner</span>
                        <span className="text-xs font-black text-white truncate drop-shadow">
                          {newName.trim() || 'Nome da sua Aventura'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => { setNewBanner(''); setBannerUrlInput(''); }}
                        title="Remover banner"
                        className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-black/70 hover:bg-rose-600 text-white transition"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={busy || uploadingBanner}
                  className="w-full py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold"
                >
                  + Criar Aventura
                </button>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  const ok = await onJoinCampaign(joinCode);
                  if (ok) setJoinCode('');
                  setBusy(false);
                }}
                className="bg-slate-950/90 border border-cyan-500/30 rounded-xl p-3.5 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                    <Users className="w-4 h-4" /> Entrar em uma Mesa (Jogador)
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Código de convite (ex.: DIGI-7K9P2A)"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-400 rounded-lg px-2.5 py-1.5 text-xs font-mono uppercase outline-none"
                  />
                  <p className="text-[11px] text-slate-400">
                    Peça o código ao Mestre. Suas fichas nessa mesa só podem ser editadas por você.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold"
                >
                  Entrar na Aventura
                </button>
              </form>
            </div>

            {/* Lista: Mesas que eu Mestro */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase text-amber-300 flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5" /> Mesas que eu Mestro ({gmCampaigns.length})
              </h3>
              {gmCampaigns.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-950/50 border border-slate-800 rounded-xl p-3">
                  Você ainda não criou nenhuma mesa.
                </p>
              ) : gmCampaigns.map((c) => {
                const hasBanner = isValidImageUrl(c.bannerImage);
                return (
                  <div
                    key={c.id}
                    className={`relative overflow-hidden rounded-xl border transition ${
                      hasBanner ? 'p-3.5 min-h-[78px]' : 'p-3'
                    } flex flex-wrap items-center justify-between gap-2 ${
                      c.id === activeCampaignId ? 'bg-amber-950/30 border-amber-400 shadow-lg shadow-amber-950/40' : 'bg-slate-950/80 border-slate-800 hover:border-amber-500/50'
                    }`}
                  >
                    {hasBanner && (
                      <>
                        <img
                          src={c.bannerImage}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070b14]/92 via-[#070b14]/72 to-[#070b14]/65" />
                      </>
                    )}
                    <div className="relative z-10 min-w-0 flex-1">
                      <div className="text-sm font-black text-white flex items-center gap-2 flex-wrap drop-shadow">
                        <span className="truncate">{c.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-900/90 border border-cyan-500/30 text-cyan-300">{c.inviteCode}</span>
                      </div>
                      {c.description && <p className="text-[11px] text-slate-200/90 truncate drop-shadow mt-0.5">{c.description}</p>}
                    </div>
                    <div className="relative z-10 flex items-center gap-1.5 shrink-0">
                      <button onClick={() => onCopyCode(c.inviteCode)} className="px-2 py-1 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 text-cyan-300 text-[11px] font-bold flex items-center gap-1 backdrop-blur-sm">
                        <Copy className="w-3 h-3" /> Código
                      </button>
                      <button onClick={() => onOpenCampaign(c.id)} className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow">
                        Abrir Painel
                      </button>
                      <button onClick={() => onLeaveOrDelete(c)} className="p-1.5 text-rose-300 bg-slate-950/60 hover:bg-rose-950 rounded-lg backdrop-blur-sm" title="Excluir mesa">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Lista: Mesas que eu Jogo */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase text-cyan-300 flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" /> Mesas que eu Jogo ({playerCampaigns.length})
              </h3>
              {playerCampaigns.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-950/50 border border-slate-800 rounded-xl p-3">
                  Você ainda não entrou em nenhuma mesa como jogador.
                </p>
              ) : playerCampaigns.map((c) => {
                const hasBanner = isValidImageUrl(c.bannerImage);
                return (
                  <div
                    key={c.id}
                    className={`relative overflow-hidden rounded-xl border transition ${
                      hasBanner ? 'p-3.5 min-h-[78px]' : 'p-3'
                    } flex flex-wrap items-center justify-between gap-2 ${
                      c.id === activeCampaignId ? 'bg-cyan-950/40 border-cyan-400 shadow-lg shadow-cyan-950/40' : 'bg-slate-950/80 border-slate-800 hover:border-cyan-500/50'
                    }`}
                  >
                    {hasBanner && (
                      <>
                        <img
                          src={c.bannerImage}
                          alt=""
                          aria-hidden="true"
                          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070b14]/92 via-[#070b14]/72 to-[#070b14]/65" />
                      </>
                    )}
                    <div className="relative z-10 min-w-0 flex-1">
                      <div className="text-sm font-black text-white truncate drop-shadow">{c.name}</div>
                      <div className="text-[11px] text-slate-200/85 drop-shadow">Mestre: {c.gmName}</div>
                      {c.description && <p className="text-[11px] text-slate-300/85 truncate drop-shadow mt-0.5">{c.description}</p>}
                    </div>
                    <div className="relative z-10 flex items-center gap-1.5 shrink-0">
                      <button onClick={() => onOpenCampaign(c.id)} className="px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold shadow">
                        Abrir Mesa
                      </button>
                      <button onClick={() => onLeaveOrDelete(c)} className="p-1.5 text-slate-200 bg-slate-950/60 hover:text-rose-400 rounded-lg backdrop-blur-sm" title="Sair da mesa">
                        <LogOut className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// SUBCOMPONENTE: PAINEL DA MESA (VISÃO DO MESTRE & VISÃO DO JOGADOR)
// ============================================================================
function CampaignDashboard({
  campaign, isGM, campaignSheets, personalSheets, tokenCount = 0, onOpenBoard,
  onCopyCode, onOpenSheet, onCreateBlank, onImportPersonal, onDeleteSheet,
  onUpdateBanner, showToast
}) {
  const [selectedImportId, setSelectedImportId] = useState(personalSheets[0]?.id || '');
  const [editingBanner, setEditingBanner] = useState(false);
  const [bannerUrlDraft, setBannerUrlDraft] = useState('');
  const [savingBanner, setSavingBanner] = useState(false);
  const dashBannerFileRef = useRef(null);

  const hasBanner = isValidImageUrl(campaign.bannerImage);

  const handleDashboardBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !onUpdateBanner) return;
    setSavingBanner(true);
    try {
      const dataUrl = await compressBannerImageFile(file);
      const ok = await onUpdateBanner(dataUrl);
      if (ok) setEditingBanner(false);
    } catch {
      showToast?.('Erro ao processar a imagem do banner.', 'error');
    } finally {
      setSavingBanner(false);
      e.target.value = '';
    }
  };

  const getQuickSheetSummary = (sh) => {
    const t = sh.tamer || {};
    const tc = computeTamerCalc(t);
    const d0 = sh.digimons?.[0];
    const dc = d0 ? computeDigimonCalc(d0, t) : null;
    const digiName = dc?.activeForm?.name || 'Sem Digimon';
    const conds = [...(t.conditions || []), ...(d0?.conditions || [])];
    return { hpMax: tc.hpMax, pvinMax: tc.pvinMax, digiName, digiHp: d0?.hpCurrent ?? 0, digiHpMax: dc?.hpMax ?? 0, conds };
  };

  return (
    <div className="space-y-4">
      {/* Cabeçalho da Aventura (com Banner de Fundo opcional) */}
      <section className={`relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-purple-950/30 border border-purple-500/30 rounded-2xl p-5 space-y-3 ${hasBanner ? 'min-h-[190px] shadow-xl shadow-black/40' : ''}`}>
        {hasBanner && (
          <>
            <img
              src={campaign.bannerImage}
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070b14]/92 via-[#070b14]/70 to-[#070b14]/82" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070b14]/90 via-transparent to-[#070b14]/35" />
          </>
        )}

        <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5 flex-1 min-w-[220px]">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`text-[11px] font-black px-2 py-0.5 rounded-lg backdrop-blur-sm ${
                isGM ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50' : 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
              }`}>
                {isGM ? 'PAINEL DO MESTRE (SOMENTE LEITURA)' : 'ÁREA DO JOGADOR'}
              </span>
              <span className="text-xs text-slate-300 drop-shadow">Mestre: <strong className="text-white">{campaign.gmName}</strong></span>
              {isGM && onUpdateBanner && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingBanner((p) => !p);
                    setBannerUrlDraft(campaign.bannerImage?.startsWith('http') ? campaign.bannerImage : '');
                  }}
                  className="px-2 py-0.5 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-amber-400/40 text-amber-200 text-[11px] font-bold flex items-center gap-1 backdrop-blur-sm transition"
                >
                  <Camera className="w-3 h-3 text-amber-400" />
                  <span>{hasBanner ? 'Alterar Banner' : 'Adicionar Banner'}</span>
                </button>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight drop-shadow-md">{campaign.name}</h2>
            {campaign.description && <p className="text-xs sm:text-sm text-slate-200/95 max-w-2xl drop-shadow">{campaign.description}</p>}
          </div>

          <div className="bg-slate-950/85 backdrop-blur-md border border-cyan-500/35 rounded-xl p-3 text-center space-y-1 shadow-lg">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Código de Convite</span>
            <div className="text-lg font-mono font-black text-cyan-300 tracking-wider">{campaign.inviteCode}</div>
            <button
              onClick={() => onCopyCode(campaign.inviteCode)}
              className="w-full px-3 py-1 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold flex items-center justify-center gap-1"
            >
              <Copy className="w-3 h-3" /> Copiar Código
            </button>
          </div>
        </div>

        {/* Barra de Edição do Banner (Somente Mestre) */}
        {isGM && editingBanner && (
          <div className="relative z-10 bg-slate-950/90 backdrop-blur-md border border-amber-500/40 rounded-xl p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4" /> Banner de Fundo da Mesa
              </span>
              <button
                type="button"
                onClick={() => setEditingBanner(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={savingBanner}
                onClick={() => dashBannerFileRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{savingBanner ? 'Salvando...' : 'Enviar do PC / Celular'}</span>
              </button>
              <input
                ref={dashBannerFileRef}
                type="file"
                accept="image/*"
                onChange={handleDashboardBannerUpload}
                className="hidden"
              />
              <div className="flex items-center gap-1.5 flex-1 min-w-[210px]">
                <input
                  type="url"
                  placeholder="Ou cole a URL da imagem (https://...)"
                  value={bannerUrlDraft}
                  onChange={(e) => setBannerUrlDraft(e.target.value)}
                  className="flex-1 min-w-0 bg-slate-900 border border-slate-700 focus:border-amber-400 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                />
                <button
                  type="button"
                  disabled={savingBanner}
                  onClick={async () => {
                    setSavingBanner(true);
                    const ok = await onUpdateBanner(bannerUrlDraft.trim());
                    if (ok) setEditingBanner(false);
                    setSavingBanner(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold"
                >
                  Aplicar URL
                </button>
              </div>
              {hasBanner && (
                <button
                  type="button"
                  disabled={savingBanner}
                  onClick={async () => {
                    setSavingBanner(true);
                    const ok = await onUpdateBanner('');
                    if (ok) {
                      setBannerUrlDraft('');
                      setEditingBanner(false);
                    }
                    setSavingBanner(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-rose-950/80 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remover
                </button>
              )}
            </div>
          </div>
        )}

        {onOpenBoard && (
          <div className="relative z-10 pt-2.5 border-t border-white/15 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-slate-200 flex items-center gap-2 drop-shadow">
              <MapIcon className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>
                <strong className="text-cyan-200">Tabuleiro / Grid Tático (1 qd = 1,5m)</strong> — Mapa ao vivo, tokens com PV/PVin e régua de distância.
              </span>
            </div>
            <button
              onClick={onOpenBoard}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-500 hover:to-purple-500 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-lg shadow-cyan-950/50 transition"
            >
              <MapIcon className="w-4 h-4" />
              <span>Abrir Tabuleiro Tático</span>
              {tokenCount > 0 && (
                <span className="bg-black/30 px-1.5 py-0.5 rounded-md text-[10px]">{tokenCount} token{tokenCount > 1 ? 's' : ''}</span>
              )}
            </button>
          </div>
        )}
      </section>

      {/* Ações do Jogador: Criar Ficha Nova ou Importar Ficha Pessoal */}
      {!isGM && (
        <section className="bg-slate-900/80 border border-cyan-500/25 rounded-2xl p-4 space-y-3">
          <h3 className="text-sm font-bold uppercase text-cyan-300">Suas Fichas nesta Aventura</h3>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={onCreateBlank}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Criar Nova Ficha na Mesa
            </button>

            {personalSheets.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                <select
                  value={selectedImportId}
                  onChange={(e) => setSelectedImportId(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 outline-none"
                >
                  {personalSheets.map((ps) => (
                    <option key={ps.id} value={ps.id}>
                      {ps.tamer?.name || 'Domador'} (Nv {ps.tamer?.level || 1})
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    const found = personalSheets.find((ps) => ps.id === selectedImportId) || personalSheets[0];
                    if (found) onImportPersonal(found);
                  }}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/30 text-cyan-200 text-xs font-bold"
                >
                  Copiar Ficha Pessoal p/ Mesa
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Grid de Fichas da Mesa (Ao Vivo) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase text-slate-300 flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-400" />
            {isGM ? `Fichas dos Jogadores (${campaignSheets.length})` : `Minhas Fichas na Mesa (${campaignSheets.length})`}
          </h3>
          {isGM && (
            <span className="text-[11px] text-amber-300/90 flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" /> Atualização em tempo real • Somente Leitura
            </span>
          )}
        </div>

        {campaignSheets.length === 0 ? (
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-8 text-center space-y-2">
            <Users className="w-10 h-10 mx-auto text-slate-600" />
            <p className="text-sm font-bold text-slate-300">
              {isGM ? 'Nenhuma ficha de jogador nesta mesa ainda' : 'Você ainda não criou uma ficha nesta mesa'}
            </p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {isGM
                ? `Envie o código ${campaign.inviteCode} para seus jogadores. Assim que eles entrarem e criarem ou importarem suas fichas, todas aparecerão aqui ao vivo!`
                : 'Clique em "Criar Nova Ficha na Mesa" ou copie uma ficha pessoal acima para começar a jogar.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {campaignSheets.map((sh) => {
              const sum = getQuickSheetSummary(sh);
              return (
                <div
                  key={sh.id}
                  className="bg-slate-900/90 border border-cyan-500/25 hover:border-cyan-400/60 rounded-2xl p-4 space-y-3 transition"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-xl bg-slate-950 border border-cyan-500/40 overflow-hidden flex items-center justify-center shrink-0">
                        {sh.tamer?.photo ? (
                          <img src={sh.tamer.photo} alt={sh.tamer.name} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-6 h-6 text-cyan-500/60" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-black text-white truncate">{sh.tamer?.name || 'Domador'}</div>
                        <div className="text-[11px] text-cyan-300 truncate">
                          Nv {sh.tamer?.level || 1} • {sh.tamer?.archetype || 'Arquétipo'}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          Jogador: <strong className="text-slate-300">{sh.ownerName || 'Domador'}</strong> • Parceiro: <strong className="text-orange-300">{sum.digiName}</strong>
                        </div>
                      </div>
                    </div>

                    {!isGM && (
                      <button
                        onClick={() => onDeleteSheet(sh)}
                        title="Excluir ficha da mesa"
                        className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {/* Barras rápidas de status */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
                      <span className="text-[10px] uppercase text-rose-400 block">PV Domador</span>
                      <span className="text-xs font-black text-white">{sh.tamer?.hpCurrent ?? 0} / {sum.hpMax}</span>
                    </div>
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
                      <span className="text-[10px] uppercase text-cyan-400 block">PVin</span>
                      <span className="text-xs font-black text-cyan-300">{sh.tamer?.pvinCurrent ?? 0} / {sum.pvinMax}</span>
                    </div>
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-2">
                      <span className="text-[10px] uppercase text-emerald-400 block">PV Digimon</span>
                      <span className="text-xs font-black text-emerald-300">{sum.digiHp} / {sum.digiHpMax}</span>
                    </div>
                  </div>

                  {sum.conds.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {sum.conds.map((c, idx) => (
                        <span key={c + idx} className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-200 font-bold">
                          {c}
                        </span>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={() => onOpenSheet(sh)}
                    className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                      isGM
                        ? 'bg-amber-600/25 hover:bg-amber-600/40 border border-amber-500/50 text-amber-200'
                        : 'bg-cyan-600 hover:bg-cyan-500 text-white'
                    }`}
                  >
                    {isGM ? <><Eye className="w-3.5 h-3.5" /> Visualizar Ficha Completa</> : 'Abrir e Editar Minha Ficha'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

// ============================================================================
// SUBCOMPONENTE: ANIMAÇÃO DE DADOS 3D (DIGIVICE 3D DICE OVERLAY)
// ============================================================================
function PolyhedronDie3D({ sides, value, rolling, isChosen, isDimmed, theme, delayMs = 0 }) {
  const [displayNum, setDisplayNum] = useState(() => rollDie(sides || 20));

  useEffect(() => {
    if (!rolling) {
      setDisplayNum(value);
      return;
    }
    const interval = setInterval(() => {
      setDisplayNum(rollDie(sides || 20));
    }, 65);
    return () => clearInterval(interval);
  }, [rolling, sides, value]);

  const faceColors = {
    crit: {
      stroke: '#22d3ee',
      fill: 'rgba(8, 51, 68, 0.92)',
      inner: 'rgba(34, 211, 238, 0.35)',
      glow: '0 0 28px rgba(34, 211, 238, 0.85)',
      text: '#ecfeff',
      border: 'rgba(34, 211, 238, 0.85)'
    },
    fail: {
      stroke: '#fb7185',
      fill: 'rgba(76, 5, 25, 0.92)',
      inner: 'rgba(251, 113, 133, 0.35)',
      glow: '0 0 26px rgba(244, 63, 94, 0.85)',
      text: '#ffe4e6',
      border: 'rgba(251, 113, 133, 0.85)'
    },
    damage: {
      stroke: '#fb923c',
      fill: 'rgba(67, 20, 7, 0.92)',
      inner: 'rgba(251, 146, 60, 0.32)',
      glow: '0 0 24px rgba(249, 115, 22, 0.75)',
      text: '#ffedd5',
      border: 'rgba(251, 146, 60, 0.8)'
    },
    roll: {
      stroke: '#38bdf8',
      fill: 'rgba(15, 23, 42, 0.94)',
      inner: 'rgba(56, 189, 248, 0.28)',
      glow: '0 0 22px rgba(56, 189, 248, 0.65)',
      text: '#e0f2fe',
      border: 'rgba(56, 189, 248, 0.75)'
    }
  }[theme] || {
    stroke: '#38bdf8',
    fill: 'rgba(15, 23, 42, 0.94)',
    inner: 'rgba(56, 189, 248, 0.28)',
    glow: '0 0 22px rgba(56, 189, 248, 0.65)',
    text: '#e0f2fe',
    border: 'rgba(56, 189, 248, 0.75)'
  };

  const renderShape = (numText, isBack = false) => {
    const s = Number(sides) || 20;
    const opacity = isBack ? 0.5 : 1;
    return (
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-lg" style={{ opacity }}>
        {s === 4 && (
          <>
            <polygon points="50,8 92,86 8,86" fill={faceColors.fill} stroke={faceColors.stroke} strokeWidth="3.5" strokeLinejoin="round" />
            <line x1="50" y1="8" x2="50" y2="62" stroke={faceColors.inner} strokeWidth="1.5" />
            <line x1="50" y1="62" x2="92" y2="86" stroke={faceColors.inner} strokeWidth="1.5" />
            <line x1="50" y1="62" x2="8" y2="86" stroke={faceColors.inner} strokeWidth="1.5" />
          </>
        )}
        {s === 6 && (
          <>
            <rect x="12" y="12" width="76" height="76" rx="14" fill={faceColors.fill} stroke={faceColors.stroke} strokeWidth="3.5" />
            <rect x="21" y="21" width="58" height="58" rx="9" fill="none" stroke={faceColors.inner} strokeWidth="1.5" />
          </>
        )}
        {s === 8 && (
          <>
            <polygon points="50,6 92,50 50,94 8,50" fill={faceColors.fill} stroke={faceColors.stroke} strokeWidth="3.5" strokeLinejoin="round" />
            <polygon points="50,20 76,50 50,80 24,50" fill="none" stroke={faceColors.inner} strokeWidth="1.5" />
          </>
        )}
        {s === 10 && (
          <>
            <polygon points="50,6 90,42 50,94 10,42" fill={faceColors.fill} stroke={faceColors.stroke} strokeWidth="3.5" strokeLinejoin="round" />
            <line x1="10" y1="42" x2="90" y2="42" stroke={faceColors.inner} strokeWidth="1.5" />
            <line x1="50" y1="6" x2="50" y2="94" stroke={faceColors.inner} strokeWidth="1.2" />
          </>
        )}
        {s === 12 && (
          <>
            <polygon points="50,7 91,37 75,86 25,86 9,37" fill={faceColors.fill} stroke={faceColors.stroke} strokeWidth="3.5" strokeLinejoin="round" />
            <polygon points="50,22 76,41 66,72 34,72 24,41" fill="none" stroke={faceColors.inner} strokeWidth="1.5" />
          </>
        )}
        {![4, 6, 8, 10, 12].includes(s) && (
          <>
            <polygon points="50,5 91,28 91,72 50,95 9,72 9,28" fill={faceColors.fill} stroke={faceColors.stroke} strokeWidth="3.5" strokeLinejoin="round" />
            <polygon points="50,18 78,66 22,66" fill="none" stroke={faceColors.inner} strokeWidth="1.6" />
            <line x1="50" y1="5" x2="50" y2="18" stroke={faceColors.inner} strokeWidth="1.4" />
            <line x1="91" y1="28" x2="78" y2="66" stroke={faceColors.inner} strokeWidth="1.4" />
            <line x1="9" y1="28" x2="22" y2="66" stroke={faceColors.inner} strokeWidth="1.4" />
            <line x1="50" y1="95" x2="78" y2="66" stroke={faceColors.inner} strokeWidth="1.4" />
            <line x1="50" y1="95" x2="22" y2="66" stroke={faceColors.inner} strokeWidth="1.4" />
          </>
        )}
        <text
          x="50"
          y={s === 4 ? '68' : '58'}
          textAnchor="middle"
          fill={faceColors.text}
          fontSize={String(numText).length > 2 ? '24' : '30'}
          fontWeight="900"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
          style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.9))' }}
        >
          {numText}
        </text>
      </svg>
    );
  };

  const cubeHalf = 36; // 72px cube depth

  return (
    <div
      className={`relative flex flex-col items-center transition-all duration-300 ${
        isDimmed ? 'opacity-40 scale-90' : isChosen ? 'scale-105' : 'scale-100'
      }`}
      style={{ perspective: '700px' }}
    >
      {/* Palco do cubo/poliedro 3D */}
      <div
        className="relative w-[76px] h-[76px] sm:w-[88px] sm:h-[88px]"
        style={{
          transformStyle: 'preserve-3d',
          animation: rolling
            ? `digiDiceTumble 0.72s cubic-bezier(0.22, 0.9, 0.3, 1) ${delayMs}ms forwards`
            : `digiDiceLand 0.35s cubic-bezier(0.18, 1.35, 0.4, 1) forwards`
        }}
      >
        {/* Face Frontal (Resultado Principal) */}
        <div
          className="absolute inset-0 flex items-center justify-center rounded-2xl"
          style={{
            transform: `translateZ(${cubeHalf}px)`,
            backfaceVisibility: 'hidden',
            filter: !rolling && isChosen ? `drop-shadow(${faceColors.glow})` : 'none'
          }}
        >
          {renderShape(displayNum)}
        </div>
        {/* Face Traseira */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ transform: `rotateY(180deg) translateZ(${cubeHalf}px)`, backfaceVisibility: 'hidden' }}
        >
          {renderShape(Math.max(1, ((displayNum + 2) % (sides || 20)) || (sides || 20)), true)}
        </div>
        {/* Face Direita */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ transform: `rotateY(90deg) translateZ(${cubeHalf}px)`, backfaceVisibility: 'hidden' }}
        >
          {renderShape(Math.max(1, ((displayNum + 3) % (sides || 20)) || (sides || 20)), true)}
        </div>
        {/* Face Esquerda */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ transform: `rotateY(-90deg) translateZ(${cubeHalf}px)`, backfaceVisibility: 'hidden' }}
        >
          {renderShape(Math.max(1, ((displayNum + 7) % (sides || 20)) || (sides || 20)), true)}
        </div>
        {/* Face Superior */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ transform: `rotateX(90deg) translateZ(${cubeHalf}px)`, backfaceVisibility: 'hidden' }}
        >
          {renderShape(Math.max(1, ((displayNum + 11) % (sides || 20)) || (sides || 20)), true)}
        </div>
        {/* Face Inferior */}
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ transform: `rotateX(-90deg) translateZ(${cubeHalf}px)`, backfaceVisibility: 'hidden' }}
        >
          {renderShape(Math.max(1, ((displayNum + 5) % (sides || 20)) || (sides || 20)), true)}
        </div>
      </div>

      {/* Sombra projetada no chão */}
      <div
        className="w-12 h-2.5 rounded-full mt-2 transition-all duration-300"
        style={{
          background: 'radial-gradient(circle, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0) 75%)',
          transform: rolling ? 'scale(0.6)' : 'scale(1.1)',
          opacity: rolling ? 0.45 : 0.85
        }}
      />
      <span className="text-[10px] font-mono font-bold text-slate-400 mt-0.5">d{sides || 20}</span>
    </div>
  );
}

function Dice3DOverlay({ roll, onClose }) {
  const [phase, setPhase] = useState('rolling'); // 'rolling' | 'settled'
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setPhase('rolling');
    const settleTimer = setTimeout(() => setPhase('settled'), 760);
    const closeTimer = setTimeout(() => onCloseRef.current?.(), 3300);
    return () => {
      clearTimeout(settleTimer);
      clearTimeout(closeTimer);
    };
  }, [roll.id]);

  const diceInfo = roll.dice3d || { sides: 20, rolls: [roll.total ?? 1], chosen: roll.total ?? 1, bonus: 0, mode: 'quick' };
  const allRolls = Array.isArray(diceInfo.rolls) && diceInfo.rolls.length > 0 ? diceInfo.rolls : [roll.total ?? 1];
  const visibleRolls = allRolls.slice(0, 6);
  const extraDiceCount = Math.max(0, allRolls.length - visibleRolls.length);

  const isCrit = roll.type === 'crit';
  const isFail = roll.type === 'fail';
  const isDamage = roll.type === 'damage';
  const theme = isCrit ? 'crit' : isFail ? 'fail' : isDamage ? 'damage' : 'roll';

  // Destaca apenas um dado escolhido quando for Vantagem / Desvantagem / Sobrecarga
  const isPickOneMode = ['adv', 'dis', 'abs'].includes(diceInfo.mode) && visibleRolls.length > 1;
  const chosenIndex = isPickOneMode ? visibleRolls.findIndex((v) => v === diceInfo.chosen) : -1;

  const borderThemeClass = isCrit
    ? 'border-cyan-400 shadow-cyan-500/40 bg-gradient-to-b from-slate-950/95 via-cyan-950/90 to-slate-950/95'
    : isFail
      ? 'border-rose-500 shadow-rose-500/40 bg-gradient-to-b from-slate-950/95 via-rose-950/90 to-slate-950/95'
      : isDamage
        ? 'border-orange-400 shadow-orange-500/35 bg-gradient-to-b from-slate-950/95 via-orange-950/85 to-slate-950/95'
        : 'border-cyan-500/60 shadow-cyan-500/25 bg-gradient-to-b from-slate-950/95 via-slate-900/95 to-slate-950/95';

  return (
    <div className="fixed inset-0 z-[60] pointer-events-none flex items-center justify-center p-4">
      <style>{`
        @keyframes digiDiceTumble {
          0% {
            transform: translateY(-110px) scale(0.55) rotateX(0deg) rotateY(0deg) rotateZ(0deg);
            opacity: 0;
          }
          20% {
            opacity: 1;
          }
          55% {
            transform: translateY(14px) scale(1.06) rotateX(460deg) rotateY(620deg) rotateZ(220deg);
          }
          78% {
            transform: translateY(-18px) scale(0.98) rotateX(640deg) rotateY(940deg) rotateZ(320deg);
          }
          100% {
            transform: translateY(0px) scale(1) rotateX(720deg) rotateY(1080deg) rotateZ(360deg);
          }
        }
        @keyframes digiDiceLand {
          0% { transform: scale(1.16) rotateX(12deg) rotateY(-12deg); }
          60% { transform: scale(0.96) rotateX(-4deg) rotateY(4deg); }
          100% { transform: scale(1) rotateX(0deg) rotateY(0deg); }
        }
        @keyframes digiDiceShake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px) rotate(-1deg); }
          40% { transform: translateX(8px) rotate(1deg); }
          60% { transform: translateX(-5px); }
          80% { transform: translateX(5px); }
        }
        @keyframes digiDicePop {
          0% { transform: scale(0.7); opacity: 0; }
          65% { transform: scale(1.12); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes digiShockwave {
          0% { transform: scale(0.5); opacity: 0.9; }
          100% { transform: scale(2.1); opacity: 0; }
        }
      `}</style>

      <div
        onClick={onClose}
        title="Clique para fechar"
        className={`pointer-events-auto cursor-pointer relative overflow-hidden rounded-3xl border-2 px-6 py-5 sm:px-8 sm:py-6 shadow-2xl backdrop-blur-xl max-w-md w-full text-center space-y-4 ${borderThemeClass}`}
        style={phase === 'settled' && isFail ? { animation: 'digiDiceShake 0.42s ease-out' } : undefined}
      >
        {/* Onda de impacto ao cravar o resultado */}
        {phase === 'settled' && (
          <div
            className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-2 ${
              isCrit ? 'border-cyan-300' : isFail ? 'border-rose-400' : isDamage ? 'border-orange-400' : 'border-sky-400/70'
            }`}
            style={{ animation: 'digiShockwave 0.65s ease-out forwards' }}
          />
        )}

        {/* Cabeçalho: Remetente + Título da Rolagem */}
        <div className="relative z-10 space-y-1">
          {roll.actorName && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900/90 border border-slate-700/80 text-[11px] font-bold text-purple-200">
              {roll.isGM && <Crown className="w-3 h-3 text-amber-400" />}
              <span className="truncate max-w-[220px]">{roll.actorName}</span>
            </div>
          )}
          <div className="text-sm sm:text-base font-extrabold text-white tracking-wide truncate">
            {roll.title}
          </div>
        </div>

        {/* Palco dos Dados 3D */}
        <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 py-2 min-h-[118px]">
          {visibleRolls.map((val, idx) => {
            const isChosen = !isPickOneMode || idx === chosenIndex;
            const isDimmed = phase === 'settled' && isPickOneMode && idx !== chosenIndex;
            return (
              <PolyhedronDie3D
                key={`${roll.id}-${idx}`}
                sides={diceInfo.sides}
                value={val}
                rolling={phase === 'rolling'}
                isChosen={isChosen}
                isDimmed={isDimmed}
                theme={theme}
                delayMs={idx * 45}
              />
            );
          })}
          {extraDiceCount > 0 && (
            <div className="px-2.5 py-1 rounded-xl bg-slate-900/90 border border-slate-700 text-xs font-bold text-slate-300">
              +{extraDiceCount} dado{extraDiceCount > 1 ? 's' : ''}
            </div>
          )}
        </div>

        {/* Resultado Final */}
        <div className="relative z-10 min-h-[60px] flex flex-col items-center justify-center">
          {phase === 'rolling' ? (
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-cyan-300/90 animate-pulse">
              <Dices className="w-4 h-4 animate-spin" /> Rolando no Digivice...
            </div>
          ) : (
            <div className="space-y-1" style={{ animation: 'digiDicePop 0.28s ease-out forwards' }}>
              <div className="flex items-center justify-center gap-2.5">
                <span className={`text-4xl sm:text-5xl font-black tracking-tight ${
                  isCrit ? 'text-cyan-300 drop-shadow-[0_0_14px_rgba(34,211,238,0.8)]' :
                  isFail ? 'text-rose-400 drop-shadow-[0_0_14px_rgba(244,63,94,0.8)]' :
                  isDamage ? 'text-orange-300 drop-shadow-[0_0_14px_rgba(251,146,60,0.7)]' :
                  'text-white'
                }`}>
                  {roll.total}
                </span>
                {isCrit && (
                  <span className="px-2.5 py-1 rounded-xl bg-cyan-400 text-slate-950 text-xs font-black tracking-wider shadow-lg shadow-cyan-400/40">
                    CRÍTICO!
                  </span>
                )}
                {isFail && (
                  <span className="px-2.5 py-1 rounded-xl bg-rose-600 text-white text-xs font-black tracking-wider shadow-lg shadow-rose-500/40">
                    FALHA!
                  </span>
                )}
                {isDamage && (
                  <span className="px-2.5 py-1 rounded-xl bg-orange-500/25 border border-orange-400 text-orange-200 text-xs font-black tracking-wider">
                    DANO
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-300/90 max-w-xs mx-auto line-clamp-2">
                {roll.detail}
              </p>
            </div>
          )}
        </div>

        <div className="relative z-10 text-[10px] text-slate-500">
          Clique para fechar • Fecha automaticamente
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// SUBCOMPONENTE: TABULEIRO TÁTICO VTT PRO (GRID ROLL20/FOUNDRY + NÉVOA + BESTIÁRIO)
// ============================================================================
const TOKEN_COLOR_PRESETS = [
  { label: 'Ciano (Domador)', value: '#22d3ee' },
  { label: 'Laranja (Digimon)', value: '#fb923c' },
  { label: 'Vermelho (Inimigo)', value: '#f43f5e' },
  { label: 'Roxo (Chefe)', value: '#a855f7' },
  { label: 'Esmeralda (Aliado/NPC)', value: '#10b981' },
  { label: 'Dourado (Especial)', value: '#f59e0b' }
];

const GRID_COLOR_PRESETS = [
  { label: 'Ciano', value: '#22d3ee' },
  { label: 'Branco', value: '#ffffff' },
  { label: 'Preto', value: '#000000' },
  { label: 'Laranja', value: '#fb923c' },
  { label: 'Roxo', value: '#c084fc' }
];

const formatMeters = (squares, cellMeters = 1.5) => {
  const m = squares * cellMeters;
  return Number.isInteger(m) ? `${m}m` : `${m.toFixed(1).replace('.', ',')}m`;
};

const colIndexToLetters = (idx) => {
  let n = idx;
  let out = '';
  do {
    out = String.fromCharCode(65 + (n % 26)) + out;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return out;
};

// Calcula todos os quadrados dentro de um raio circular (para revelação da névoa por proximidade)
const getCellsInRadius = (centerX, centerY, radius, cols, rows) => {
  const out = [];
  const rSq = (radius + 0.45) * (radius + 0.45);
  const minX = Math.max(0, Math.floor(centerX - radius - 1));
  const maxX = Math.min(cols - 1, Math.ceil(centerX + radius + 1));
  const minY = Math.max(0, Math.floor(centerY - radius - 1));
  const maxY = Math.min(rows - 1, Math.ceil(centerY + radius + 1));
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const dx = x - centerX;
      const dy = y - centerY;
      if (dx * dx + dy * dy <= rSq) {
        out.push(`${x},${y}`);
      }
    }
  }
  return out;
};

function TokenAvatar({ name, photo, isDigimon = false }) {
  const [apiPhoto, setApiPhoto] = useState('');

  useEffect(() => {
    if (isValidImageUrl(photo)) {
      setApiPhoto('');
      return;
    }
    const clean = String(name || '').trim();
    if (!isDigimon || clean.length < 3) {
      setApiPhoto('');
      return;
    }
    const key = normalizeText(clean);
    if (digiApiImageCache[key]) {
      setApiPhoto(digiApiImageCache[key]);
      return;
    }
    let cancelled = false;
    fetch(`https://digi-api.com/api/v1/digimon/${encodeURIComponent(clean)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        const img = data?.images?.[0]?.href || '';
        if (img) {
          digiApiImageCache[key] = img;
          setApiPhoto(img);
        }
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [name, photo, isDigimon]);

  const src = isValidImageUrl(photo) ? photo : apiPhoto;
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        draggable={false}
        className="w-full h-full object-cover pointer-events-none select-none"
      />
    );
  }
  const initials = String(name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <span className="text-xs sm:text-sm font-black text-white select-none pointer-events-none">
      {initials || '?'}
    </span>
  );
}

function TacticalBoard({
  campaign, user, isGM, boardConfig, scenes = [], activeScene, allTokens = [], tokens,
  campaignSheets, personalSheets, digimonCatalog = [],
  bestiary = [], isSyncingBestiary = false, bestiaryLastSync = null,
  onSyncBestiary, onRollBestiaryAction,
  onUpdateConfig, onUpdateFog, onCreateScene, onSelectScene, onRenameScene, onDeleteScene,
  onUpsertToken, onDeleteToken, onExitBoard, onCopyCode,
  sheetDrawerOpen, onToggleSheetDrawer, chatOpen, onToggleChat, onOpenMobileRoller, showToast
}) {
  // Ferramentas: 'move' | 'ruler' | 'align' | 'fog-reveal' | 'fog-hide'
  const [tool, setTool] = useState('move');
  const [zoom, setZoom] = useState(1);
  const [selectedTokenId, setSelectedTokenId] = useState(null);
  const [showTokenStatblock, setShowTokenStatblock] = useState(false);

  // Popovers & Modais do Mestre / Jogador
  const [showMapPanel, setShowMapPanel] = useState(false);
  const [showScenesPanel, setShowScenesPanel] = useState(false);
  const [showFogPanel, setShowFogPanel] = useState(false);
  const [fogBrushSize, setFogBrushSize] = useState(3); // 1 | 3 | 5
  const [showBestiaryModal, setShowBestiaryModal] = useState(false);
  const [bestiaryStageFilter, setBestiaryStageFilter] = useState('Todos');
  const [bestiarySearch, setBestiarySearch] = useState('');
  const [expandedBestiaryId, setExpandedBestiaryId] = useState(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [addTab, setAddTab] = useState('sheets'); // 'sheets' | 'custom'

  // Inputs de Cenas
  const [newSceneName, setNewSceneName] = useState('');
  const [renamingSceneId, setRenamingSceneId] = useState(null);
  const [renameSceneDraft, setRenameSceneDraft] = useState('');

  // Inputs de Mapa & Grade (Foundry / Roll20)
  const [mapUrlDraft, setMapUrlDraft] = useState(boardConfig.mapImage?.startsWith('http') ? boardConfig.mapImage : '');
  const [uploadingMap, setUploadingMap] = useState(false);
  const [mapImgError, setMapImgError] = useState(false);
  const [detectedAspect, setDetectedAspect] = useState(0);

  // Rascunho local suave para sliders do Foundry (salva ao soltar para não spammar Firestore)
  const [localGridSize, setLocalGridSize] = useState(Number(boardConfig.gridSize) || 60);
  const [localOffsetX, setLocalOffsetX] = useState(Number(boardConfig.gridOffsetX) || 0);
  const [localOffsetY, setLocalOffsetY] = useState(Number(boardConfig.gridOffsetY) || 0);

  // Preview local da pintura manual de névoa (salva em lote ao soltar o mouse)
  const [localFogCells, setLocalFogCells] = useState(null);
  const fogPaintActiveRef = useRef(false);
  const localFogCellsRef = useRef(null);
  localFogCellsRef.current = localFogCells;

  const mapFileRef = useRef(null);
  const tokenPhotoRef = useRef(null);
  const customPhotoRef = useRef(null);

  // Formulário de token customizado
  const [customToken, setCustomToken] = useState({
    name: '',
    photo: '',
    color: isGM ? '#f43f5e' : '#22d3ee',
    size: 1,
    hp: 60,
    hpMax: 60,
    hpTemp: 0,
    pvin: 0,
    pvinMax: 0,
    showPvin: false,
    isDigimon: true
  });
  const [catalogSearch, setCatalogSearch] = useState('');

  // Referências de Viewport, Grid, Arraste, Régua, Alinhamento 3x3 e Pan
  const viewportRef = useRef(null);
  const gridRef = useRef(null);

  const [dragState, setDragState] = useState(null);
  const dragStateRef = useRef(null);
  dragStateRef.current = dragState;

  const [rulerState, setRulerState] = useState(null);
  const rulerStateRef = useRef(null);
  rulerStateRef.current = rulerState;

  const [alignBox, setAlignBox] = useState(null);
  const alignBoxRef = useRef(null);
  alignBoxRef.current = alignBox;

  const [panState, setPanState] = useState(null);
  const panStateRef = useRef(null);
  panStateRef.current = panState;

  // Sincroniza sliders locais quando Firestore ou cena mudar
  useEffect(() => {
    setLocalGridSize(Math.max(24, Math.min(180, Number(boardConfig.gridSize) || 60)));
    setLocalOffsetX(Number(boardConfig.gridOffsetX) || 0);
    setLocalOffsetY(Number(boardConfig.gridOffsetY) || 0);
  }, [boardConfig.gridSize, boardConfig.gridOffsetX, boardConfig.gridOffsetY, activeScene?.id]);

  useEffect(() => {
    setMapImgError(false);
    setDetectedAspect(0);
    setMapUrlDraft(boardConfig.mapImage?.startsWith('http') ? boardConfig.mapImage : '');
  }, [boardConfig.mapImage, activeScene?.id]);

  useEffect(() => {
    setSelectedTokenId(null);
    setShowTokenStatblock(false);
    setRulerState(null);
    setAlignBox(null);
    setLocalFogCells(null);
  }, [activeScene?.id]);

  // ============================================================================
  // MATEMÁTICA DA GRADE ESTILO FOUNDRY VTT / ROLL20 (QUADRADOS SEMPRE 1:1!)
  // ============================================================================
  const hasMapImage = Boolean(boardConfig.mapImage && !mapImgError);
  const gridSize = Math.max(24, Math.min(180, Number(localGridSize) || 60));
  const offsetX = Number(localOffsetX) || 0;
  const offsetY = Number(localOffsetY) || 0;
  const cellMeters = Number(boardConfig.cellMeters) || 1.5;

  const effectiveAspect = Number(boardConfig.mapAspect) || detectedAspect || (16 / 9);
  const emptyCols = Math.max(6, Math.min(40, Number(boardConfig.cols) || 20));
  const emptyRows = Math.max(6, Math.min(30, Number(boardConfig.rows) || 14));

  const baseBoardW = hasMapImage ? 1200 : emptyCols * gridSize;
  const baseBoardH = hasMapImage ? Math.round(1200 / effectiveAspect) : emptyRows * gridSize;

  const cols = hasMapImage
    ? Math.max(4, Math.ceil((baseBoardW - Math.min(0, offsetX)) / gridSize) + 1)
    : emptyCols;
  const rows = hasMapImage
    ? Math.max(4, Math.ceil((baseBoardH - Math.min(0, offsetY)) / gridSize) + 1)
    : emptyRows;

  const boardWidth = Math.round(baseBoardW * zoom);
  const boardHeight = Math.round(baseBoardH * zoom);
  const cellPx = gridSize * zoom; // SEMPRE QUADRADO 1:1 PERFEITO!
  const ox = offsetX * zoom;
  const oy = offsetY * zoom;

  // Névoa de Guerra ativa na cena (com suporte a Modo Dungeon sem memória de rastro!)
  const fogEnabled = Boolean(boardConfig.fogEnabled);
  const fogPersist = boardConfig.fogPersist !== undefined ? Boolean(boardConfig.fogPersist) : true;
  const visionRadius = Math.max(1, Math.min(15, Number(boardConfig.visionRadius ?? 4)));
  const storedRevealedArray = localFogCells !== null ? localFogCells : (boardConfig.revealedCells || []);

  const handleFitToScreen = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const availW = Math.max(200, vp.clientWidth - 32);
    const availH = Math.max(200, vp.clientHeight - 32);
    const fitW = availW / Math.max(1, baseBoardW);
    const fitH = availH / Math.max(1, baseBoardH);
    const ideal = Math.max(0.35, Math.min(1.6, Number(Math.min(fitW, fitH).toFixed(2))));
    setZoom(ideal);
  }, [baseBoardW, baseBoardH]);

  useEffect(() => {
    const t = setTimeout(() => handleFitToScreen(), 60);
    return () => clearTimeout(t);
  }, [activeScene?.id, hasMapImage, effectiveAspect, handleFitToScreen]);

  const selectedToken = useMemo(
    () => tokens.find((t) => (t.tokenId || t.id) === selectedTokenId) || null,
    [tokens, selectedTokenId]
  );

  // Mantém os dados do Bestiário do token sempre sincronizados com a planilha ao vivo
  const selectedTokenBestiary = useMemo(() => {
    if (!selectedToken) return null;
    if (!selectedToken.bestiaryData && selectedToken.linkedKind !== 'bestiary') return null;
    const liveMatch = bestiary.find((c) => normalizeText(c.name) === normalizeText(selectedToken.name));
    if (liveMatch) {
      return {
        stage: liveMatch.stage,
        element: liveMatch.element,
        type: liveMatch.type,
        nd: liveMatch.nd,
        armor: liveMatch.armor,
        speed: liveMatch.speed,
        xp: liveMatch.xp,
        cd: liveMatch.cd,
        atkBonus: liveMatch.atkBonus,
        skillBonus: liveMatch.skillBonus,
        attrs: liveMatch.attrs,
        attacks: liveMatch.attacks || [],
        passives: liveMatch.passives || []
      };
    }
    return selectedToken.bestiaryData || null;
  }, [selectedToken, bestiary]);

  const canControlToken = useCallback((tk) => {
    if (!tk || !user) return false;
    if (isGM) return true;
    return tk.ownerId === user.uid;
  }, [isGM, user]);

  const canDragToken = useCallback((tk) => {
    if (!canControlToken(tk)) return false;
    if (!isGM && boardConfig.playersCanMove === false) return false;
    return true;
  }, [canControlToken, isGM, boardConfig.playersCanMove]);

  const isAllyVisionToken = useCallback((tk) => {
    if (!tk) return false;
    if (tk.hasVision === true) return true;
    if (tk.hasVision === false) return false;
    if (tk.isEnemy) return false;
    return Boolean(tk.linkedSheetId || tk.linkedKind === 'tamer' || (tk.ownerId && tk.ownerId !== campaign.gmId));
  }, [campaign.gmId]);

  // Calcula células reveladas efetivas:
  // - Visão dinâmica ao vivo de cada token aliado (inclusive enquanto arrasta!)
  // - + células persistidas / reveladas manualmente pelo Mestre
  const { effectiveRevealedArray, effectiveRevealedSet } = useMemo(() => {
    if (!fogEnabled) {
      return { effectiveRevealedArray: [], effectiveRevealedSet: new Set() };
    }
    const merged = new Set(storedRevealedArray);
    tokens.forEach((tk) => {
      if (!isAllyVisionToken(tk)) return;
      const tkKey = tk.tokenId || tk.id;
      const isDraggingThis = dragState?.tokenId === tkKey && dragState.moved;
      const sz = Math.max(1, Math.min(3, Number(tk.size) || 1));
      const tx = isDraggingThis ? dragState.curX : (Number(tk.x) || 0);
      const ty = isDraggingThis ? dragState.curY : (Number(tk.y) || 0);
      const cx = tx + (sz - 1) / 2;
      const cy = ty + (sz - 1) / 2;
      getCellsInRadius(cx, cy, visionRadius, cols, rows).forEach((k) => merged.add(k));
    });
    return { effectiveRevealedArray: Array.from(merged), effectiveRevealedSet: merged };
  }, [fogEnabled, storedRevealedArray, tokens, isAllyVisionToken, dragState, visionRadius, cols, rows]);

  const isTokenRevealedInFog = useCallback((tk) => {
    if (!fogEnabled) return true;
    if (isAllyVisionToken(tk)) return true;
    if (user && tk.ownerId === user.uid && !isGM) return true;
    const sz = Math.max(1, Math.min(3, Number(tk.size) || 1));
    const tx = Number(tk.x) || 0;
    const ty = Number(tk.y) || 0;
    for (let dy = 0; dy < sz; dy++) {
      for (let dx = 0; dx < sz; dx++) {
        if (effectiveRevealedSet.has(`${tx + dx},${ty + dy}`)) return true;
      }
    }
    return false;
  }, [fogEnabled, isAllyVisionToken, user, isGM, effectiveRevealedSet]);

  const revealAroundToken = useCallback((tk, xOverride = null, yOverride = null) => {
    // No Modo Dungeon (fogPersist === false), não gravamos rastro permanente!
    if (!fogEnabled || !fogPersist || !isAllyVisionToken(tk)) return;
    const sz = Math.max(1, Math.min(3, Number(tk.size) || 1));
    const tx = xOverride !== null ? xOverride : (Number(tk.x) || 0);
    const ty = yOverride !== null ? yOverride : (Number(tk.y) || 0);
    const cx = tx + (sz - 1) / 2;
    const cy = ty + (sz - 1) / 2;
    const newCells = getCellsInRadius(cx, cy, visionRadius, cols, rows);
    const currentSet = new Set(boardConfig.revealedCells || []);
    let added = false;
    newCells.forEach((k) => {
      if (!currentSet.has(k)) {
        currentSet.add(k);
        added = true;
      }
    });
    if (added) {
      onUpdateFog({ revealedCells: Array.from(currentSet) });
    }
  }, [fogEnabled, fogPersist, isAllyVisionToken, visionRadius, cols, rows, boardConfig.revealedCells, onUpdateFog]);

  const applyFogBrushAt = useCallback((gx, gy, mode) => {
    const half = Math.floor(fogBrushSize / 2);
    setLocalFogCells((prev) => {
      const nextSet = new Set(prev !== null ? prev : (boardConfig.revealedCells || []));
      for (let dy = -half; dy <= half; dy++) {
        for (let dx = -half; dx <= half; dx++) {
          const cx = gx + dx;
          const cy = gy + dy;
          if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue;
          const key = `${cx},${cy}`;
          if (mode === 'fog-reveal') nextSet.add(key);
          else nextSet.delete(key);
        }
      }
      return Array.from(nextSet);
    });
  }, [fogBrushSize, boardConfig.revealedCells, cols, rows]);

  const findFreeSpot = useCallback((size = 1) => {
    const taken = new Set(tokens.map((t) => `${t.x},${t.y}`));
    const maxC = Math.max(0, cols - size - 1);
    const maxR = Math.max(0, rows - size - 1);
    for (let y = 1; y <= maxR; y++) {
      for (let x = 1; x <= maxC; x++) {
        if (!taken.has(`${x},${y}`)) return { x, y };
      }
    }
    return { x: 1, y: 1 };
  }, [tokens, cols, rows]);

  const clientToGrid = useCallback((clientX, clientY) => {
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect) return { gx: 0, gy: 0, px: 0, py: 0 };
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const gx = Math.max(0, Math.min(cols - 1, Math.floor((px - ox) / Math.max(1, cellPx))));
    const gy = Math.max(0, Math.min(rows - 1, Math.floor((py - oy) / Math.max(1, cellPx))));
    return { gx, gy, px, py };
  }, [cols, rows, ox, oy, cellPx]);

  // Listeners globais de Arraste de Token, Régua, Alinhar 3x3 (Roll20), Pincel de Névoa e Pan
  useEffect(() => {
    const handlePointerMove = (e) => {
      // 1. Pincel manual de névoa (Mestre)
      if (fogPaintActiveRef.current && (tool === 'fog-reveal' || tool === 'fog-hide')) {
        const { gx, gy } = clientToGrid(e.clientX, e.clientY);
        applyFogBrushAt(gx, gy, tool);
        return;
      }

      // 2. Ferramenta Alinhar 3x3 (Roll20)
      const ab = alignBoxRef.current;
      if (ab && ab.active) {
        const { px, py } = clientToGrid(e.clientX, e.clientY);
        setAlignBox((prev) => (prev ? { ...prev, endPx: px, endPy: py } : null));
        return;
      }

      // 3. Pan do mapa
      const ps = panStateRef.current;
      if (ps && viewportRef.current) {
        viewportRef.current.scrollLeft = ps.scrollLeft - (e.clientX - ps.startX);
        viewportRef.current.scrollTop = ps.scrollTop - (e.clientY - ps.startY);
        return;
      }

      // 4. Arraste de token
      const ds = dragStateRef.current;
      if (ds) {
        const { gx, gy, px, py } = clientToGrid(e.clientX, e.clientY);
        const movedEnough = ds.moved || Math.hypot(e.clientX - ds.startClientX, e.clientY - ds.startClientY) > 5;
        const clampedX = Math.max(0, Math.min(cols - ds.size, gx - Math.floor(ds.size / 2)));
        const clampedY = Math.max(0, Math.min(rows - ds.size, gy - Math.floor(ds.size / 2)));
        setDragState((prev) =>
          prev
            ? { ...prev, moved: movedEnough, curX: clampedX, curY: clampedY, px, py }
            : null
        );
        return;
      }

      // 5. Régua
      const rs = rulerStateRef.current;
      if (rs && rs.active) {
        const { gx, gy } = clientToGrid(e.clientX, e.clientY);
        setRulerState((prev) => (prev ? { ...prev, endX: gx, endY: gy } : null));
      }
    };

    const handlePointerUp = () => {
      if (fogPaintActiveRef.current) {
        fogPaintActiveRef.current = false;
        if (localFogCellsRef.current !== null) {
          onUpdateFog({ revealedCells: localFogCellsRef.current });
          setLocalFogCells(null);
        }
        return;
      }

      const ab = alignBoxRef.current;
      if (ab && ab.active) {
        setAlignBox(null);
        const x1 = Math.min(ab.startPx, ab.endPx) / zoom;
        const y1 = Math.min(ab.startPy, ab.endPy) / zoom;
        const w = Math.abs(ab.endPx - ab.startPx) / zoom;
        const h = Math.abs(ab.endPy - ab.startPy) / zoom;
        if (w >= 45 && h >= 45) {
          const newSize = Math.max(24, Math.min(180, Math.round(((w + h) / 2) / 3)));
          let newOx = Math.round(((x1 % newSize) + newSize) % newSize);
          let newOy = Math.round(((y1 % newSize) + newSize) % newSize);
          if (newOx >= newSize) newOx = 0;
          if (newOy >= newSize) newOy = 0;
          setLocalGridSize(newSize);
          setLocalOffsetX(newOx);
          setLocalOffsetY(newOy);
          onUpdateConfig({ gridSize: newSize, gridOffsetX: newOx, gridOffsetY: newOy, showGrid: true });
          setTool('move');
          showToast(`Grade alinhada perfeitamente! Quadrado = ${newSize}px.`, 'success');
        } else {
          showToast('Desenhe um retângulo maior cobrindo exatamente 3×3 quadrados do mapa.', 'info');
        }
        return;
      }

      if (panStateRef.current) {
        setPanState(null);
        return;
      }

      const ds = dragStateRef.current;
      if (ds) {
        setDragState(null);
        if (ds.moved && (ds.curX !== ds.origX || ds.curY !== ds.origY)) {
          const tk = tokens.find((t) => (t.tokenId || t.id) === ds.tokenId);
          if (tk) {
            onUpsertToken({ ...tk, x: ds.curX, y: ds.curY });
            revealAroundToken(tk, ds.curX, ds.curY);
          }
        } else {
          setSelectedTokenId(ds.tokenId);
        }
        return;
      }

      const rs = rulerStateRef.current;
      if (rs && rs.active) {
        setRulerState((prev) => (prev ? { ...prev, active: false } : null));
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [clientToGrid, cols, rows, tokens, zoom, tool, applyFogBrushAt, onUpsertToken, onUpdateFog, onUpdateConfig, revealAroundToken, showToast]);

  const handleImportSheetToken = (sh, kind, digimonIdx = 0) => {
    if (!user) return;
    const stats = computeSheetTokenStats(sh, kind, digimonIdx);
    const spot = findFreeSpot(1);
    const newTk = {
      sceneId: activeScene?.id || DEFAULT_SCENE_ID,
      ownerId: sh.ownerId || user.uid,
      ownerName: sh.ownerName || user.displayName || 'Domador',
      linkedSheetId: sh.campaignId === campaign.id ? sh.id : null,
      linkedKind: kind,
      linkedDigimonIdx: digimonIdx,
      hasVision: true,
      isEnemy: false,
      name: stats.name,
      photo: stats.photo,
      color: stats.color,
      x: spot.x,
      y: spot.y,
      size: 1,
      hp: stats.hp,
      hpMax: stats.hpMax,
      hpTemp: stats.hpTemp,
      pvin: stats.pvin,
      pvinMax: stats.pvinMax,
      showPvin: true,
      isDigimon: kind === 'digimon'
    };
    onUpsertToken(newTk);
    revealAroundToken(newTk, spot.x, spot.y);
    showToast(`Token "${stats.name}" adicionado à cena "${activeScene?.name || 'Cena'}"!`, 'success');
  };

  const handleSpawnBestiaryCreature = (creature) => {
    const sz = Math.max(1, Math.min(3, Number(creature.defaultSize) || 1));
    const spot = findFreeSpot(sz);
    const stageColors = {
      Bebê: '#38bdf8',
      Rookie: '#f43f5e',
      Champion: '#f97316',
      Ultimate: '#a855f7',
      Mega: '#dc2626'
    };
    onUpsertToken({
      sceneId: activeScene?.id || DEFAULT_SCENE_ID,
      ownerId: user?.uid || 'gm',
      ownerName: 'Bestiário (Mestre)',
      linkedSheetId: null,
      linkedKind: 'bestiary',
      hasVision: false,
      isEnemy: true,
      name: creature.name,
      photo: '',
      color: stageColors[creature.stage] || '#f43f5e',
      x: spot.x,
      y: spot.y,
      size: sz,
      hp: creature.hpMax || 30,
      hpMax: creature.hpMax || 30,
      hpTemp: 0,
      pvin: 0,
      pvinMax: 0,
      showPvin: false,
      isDigimon: true,
      bestiaryData: {
        stage: creature.stage,
        element: creature.element,
        type: creature.type,
        nd: creature.nd,
        armor: creature.armor,
        speed: creature.speed,
        xp: creature.xp,
        cd: creature.cd,
        atkBonus: creature.atkBonus,
        skillBonus: creature.skillBonus,
        attrs: creature.attrs,
        attacks: creature.attacks || [],
        passives: creature.passives || []
      }
    });
    showToast(`${creature.name} (${creature.stage} • PV ${creature.hpMax} • CA ${creature.armor}) colocado no mapa!`, 'success');
  };

  const handleCreateCustomToken = (e) => {
    e.preventDefault();
    const cleanName = customToken.name.trim();
    if (!cleanName) {
      showToast('Digite um nome para o token.', 'error');
      return;
    }
    const sz = Math.max(1, Math.min(3, Number(customToken.size) || 1));
    const spot = findFreeSpot(sz);
    const hpMax = Math.max(1, Number(customToken.hpMax) || 1);
    const hp = Math.max(0, Math.min(hpMax, Number(customToken.hp) || hpMax));
    const pvinMax = Math.max(0, Number(customToken.pvinMax) || 0);
    const pvin = Math.max(0, Math.min(pvinMax, Number(customToken.pvin) || 0));

    const newTk = {
      sceneId: activeScene?.id || DEFAULT_SCENE_ID,
      ownerId: user?.uid || 'gm',
      ownerName: user?.displayName || 'Mestre',
      linkedSheetId: null,
      linkedKind: customToken.isDigimon ? 'digimon' : 'npc',
      hasVision: !isGM,
      isEnemy: isGM,
      name: cleanName,
      photo: customToken.photo || '',
      color: customToken.color,
      x: spot.x,
      y: spot.y,
      size: sz,
      hp,
      hpMax,
      hpTemp: Math.max(0, Number(customToken.hpTemp) || 0),
      pvin,
      pvinMax,
      showPvin: Boolean(customToken.showPvin && pvinMax > 0),
      isDigimon: Boolean(customToken.isDigimon)
    };
    onUpsertToken(newTk);
    if (newTk.hasVision) revealAroundToken(newTk, spot.x, spot.y);
    setCustomToken((prev) => ({ ...prev, name: '', photo: '' }));
    setShowAddModal(false);
    showToast(`Token "${cleanName}" colocado no tabuleiro!`, 'success');
  };

  const handleToggleFogEnabled = async (enable) => {
    if (!enable) {
      await onUpdateFog({ fogEnabled: false });
      if (tool === 'fog-reveal' || tool === 'fog-hide') setTool('move');
      showToast('Névoa de Guerra desativada nesta cena.', 'info');
      return;
    }
    if (!fogPersist) {
      await onUpdateFog({ fogEnabled: true, revealedCells: [] });
      showToast('Névoa ativada no Modo Dungeon (visão dinâmica sem salvar rastro)!', 'success');
      return;
    }
    // No modo com memória, revela automaticamente ao redor dos tokens aliados já posicionados
    const initialRevealed = new Set(boardConfig.revealedCells || []);
    tokens.forEach((tk) => {
      if (!isAllyVisionToken(tk)) return;
      const sz = Math.max(1, Math.min(3, Number(tk.size) || 1));
      const cx = (Number(tk.x) || 0) + (sz - 1) / 2;
      const cy = (Number(tk.y) || 0) + (sz - 1) / 2;
      getCellsInRadius(cx, cy, visionRadius, cols, rows).forEach((k) => initialRevealed.add(k));
    });
    await onUpdateFog({ fogEnabled: true, revealedCells: Array.from(initialRevealed) });
    showToast('Névoa de Guerra ativada! Aproximar tokens revela automaticamente.', 'success');
  };

  const handleToggleFogPersist = async (persist) => {
    if (!persist) {
      // Modo Dungeon: limpa o rastro antigo para que só o raio atual dos tokens fique visível
      await onUpdateFog({ fogPersist: false, revealedCells: [] });
      showToast('Modo Dungeon ativo: áreas onde os jogadores já passaram voltam a escurecer!', 'info');
    } else {
      const initialRevealed = new Set(boardConfig.revealedCells || []);
      tokens.forEach((tk) => {
        if (!isAllyVisionToken(tk)) return;
        const sz = Math.max(1, Math.min(3, Number(tk.size) || 1));
        const cx = (Number(tk.x) || 0) + (sz - 1) / 2;
        const cy = (Number(tk.y) || 0) + (sz - 1) / 2;
        getCellsInRadius(cx, cy, visionRadius, cols, rows).forEach((k) => initialRevealed.add(k));
      });
      await onUpdateFog({ fogPersist: true, revealedCells: Array.from(initialRevealed) });
      showToast('Exploração persistente ativada: áreas visitadas continuam visíveis.', 'success');
    }
  };

  const handleRevealAllFog = async () => {
    const all = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) all.push(`${x},${y}`);
    }
    await onUpdateFog({ revealedCells: all });
    showToast('Toda a cena foi revelada!', 'success');
  };

  const handleResetAllFog = async () => {
    await onUpdateFog({ revealedCells: [] });
    showToast('Mapa totalmente coberto pela névoa!', 'info');
  };

  const availableSheetsForImport = useMemo(() => {
    if (isGM) return campaignSheets;
    return campaignSheets.length > 0 ? campaignSheets : personalSheets;
  }, [isGM, campaignSheets, personalSheets]);

  const filteredCatalog = useMemo(() => {
    const q = normalizeText(catalogSearch);
    if (!q) return digimonCatalog.slice(0, 18);
    return digimonCatalog
      .filter((d) => normalizeText(d.name).includes(q) || normalizeText(d.element).includes(q))
      .slice(0, 18);
  }, [digimonCatalog, catalogSearch]);

  const filteredBestiary = useMemo(() => {
    const q = normalizeText(bestiarySearch);
    return bestiary.filter((c) => {
      if (bestiaryStageFilter !== 'Todos' && c.stage !== bestiaryStageFilter) return false;
      if (!q) return true;
      return (
        normalizeText(c.name).includes(q) ||
        normalizeText(c.element).includes(q) ||
        normalizeText(c.type).includes(q) ||
        normalizeText(c.nd).includes(q)
      );
    });
  }, [bestiary, bestiaryStageFilter, bestiarySearch]);

  const rulerSquares = rulerState
    ? Math.max(Math.abs(rulerState.endX - rulerState.startX), Math.abs(rulerState.endY - rulerState.startY))
    : 0;

  return (
    <div className="h-full w-full flex flex-col bg-[#050811] overflow-hidden relative">
      {/* BARRA SUPERIOR ULTRA-COMPACTA DO VTT */}
      <div className="shrink-0 z-20 bg-[#070b14]/95 border-b border-cyan-500/25 px-2.5 sm:px-3 py-1.5 flex flex-wrap items-center justify-between gap-1.5">
        {/* Esquerda */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={onExitBoard}
            className="px-2 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1"
            title="Voltar ao Painel da Mesa"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Mesa</span>
          </button>

          {/* FICHA RÁPIDA */}
          <button
            type="button"
            onClick={onToggleSheetDrawer}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-extrabold flex items-center gap-1.5 transition shadow ${
              sheetDrawerOpen
                ? 'bg-orange-600 border-orange-400 text-white'
                : 'bg-gradient-to-r from-cyan-600 to-sky-600 hover:from-cyan-500 hover:to-sky-500 border-cyan-400/50 text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{isGM ? 'Fichas' : 'Minha Ficha'}</span>
          </button>

          {/* CENAS */}
          {isGM ? (
            <button
              type="button"
              onClick={() => { setShowScenesPanel((p) => !p); setShowMapPanel(false); setShowFogPanel(false); }}
              className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition ${
                showScenesPanel
                  ? 'bg-purple-600 border-purple-400 text-white shadow'
                  : 'bg-purple-950/60 hover:bg-purple-900/60 border-purple-500/40 text-purple-200'
              }`}
              title="Gerenciar Cenas da Mesa"
            >
              <Layers className="w-3.5 h-3.5 text-purple-300" />
              <span className="max-w-[95px] sm:max-w-[130px] truncate">{activeScene?.name || 'Cena'}</span>
              <span className="bg-black/30 px-1.5 rounded text-[10px]">{scenes.length}</span>
            </button>
          ) : (
            <div className="px-2.5 py-1.5 rounded-lg bg-purple-950/50 border border-purple-500/35 text-xs font-bold text-purple-200 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-purple-300" />
              <span className="max-w-[130px] truncate">{activeScene?.name || 'Cena Principal'}</span>
            </div>
          )}

          {/* MOVER / RÉGUA */}
          <div className="inline-flex bg-slate-950 p-0.5 rounded-lg border border-slate-800">
            <button
              type="button"
              onClick={() => { setTool('move'); setRulerState(null); setAlignBox(null); }}
              className={`px-2 py-1 rounded-md text-xs font-bold flex items-center gap-1 transition ${
                tool === 'move' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Mover tokens e arrastar o mapa"
            >
              <Move className="w-3.5 h-3.5" /> <span className="hidden xl:inline">Mover</span>
            </button>
            <button
              type="button"
              onClick={() => { setTool('ruler'); setSelectedTokenId(null); setAlignBox(null); }}
              className={`px-2 py-1 rounded-md text-xs font-bold flex items-center gap-1 transition ${
                tool === 'ruler' ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Régua tática (1 quadrado = 1,5m)"
            >
              <Ruler className="w-3.5 h-3.5" /> <span className="hidden xl:inline">Régua</span>
            </button>
          </div>

          {/* TOKENS */}
          <button
            type="button"
            onClick={() => { setShowAddModal(true); setAddTab('sheets'); }}
            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1 shadow"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isGM ? 'Tokens' : 'Meu Token'}</span>
          </button>

          {/* FERRAMENTAS EXCLUSIVAS DO MESTRE: BESTIÁRIO, MAPA & GRADE, NÉVOA, TRAVA */}
          {isGM && (
            <>
              <button
                type="button"
                onClick={() => { setShowBestiaryModal(true); setShowMapPanel(false); setShowScenesPanel(false); setShowFogPanel(false); }}
                className="px-2.5 py-1.5 rounded-lg bg-rose-950/75 hover:bg-rose-800/80 border border-rose-500/50 text-rose-200 text-xs font-extrabold flex items-center gap-1.5 shadow"
                title="Abrir Bestiário Oficial (Google Sheets Ao Vivo)"
              >
                <BookMarked className="w-3.5 h-3.5 text-rose-400" />
                <span className="hidden sm:inline">Bestiário</span>
                <span className="bg-black/35 px-1.5 rounded text-[10px]">{bestiary.length}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowMapPanel((p) => !p);
                  setShowScenesPanel(false);
                  setShowFogPanel(false);
                  if (boardConfig.mapImage?.startsWith('http')) setMapUrlDraft(boardConfig.mapImage);
                }}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition ${
                  showMapPanel || tool === 'align'
                    ? 'bg-amber-600 border-amber-400 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 border-amber-500/40 text-amber-300'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Grade</span>
              </button>

              <button
                type="button"
                onClick={() => { setShowFogPanel((p) => !p); setShowMapPanel(false); setShowScenesPanel(false); }}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 transition ${
                  showFogPanel || tool === 'fog-reveal' || tool === 'fog-hide'
                    ? 'bg-indigo-600 border-indigo-400 text-white shadow'
                    : fogEnabled
                      ? 'bg-indigo-950/80 border-indigo-400/70 text-indigo-200'
                      : 'bg-slate-900 hover:bg-slate-800 border-indigo-500/40 text-indigo-300'
                }`}
                title="Névoa de Guerra (revela ao se aproximar)"
              >
                <EyeOff className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Névoa</span>
                {fogEnabled && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />}
              </button>

              <button
                type="button"
                onClick={() => onUpdateConfig({ playersCanMove: !boardConfig.playersCanMove })}
                title={boardConfig.playersCanMove ? 'Jogadores livres para mover seus tokens. Clique para travar.' : 'Movimento dos jogadores travado. Clique para liberar.'}
                className={`p-1.5 rounded-lg border text-xs font-bold flex items-center transition ${
                  boardConfig.playersCanMove
                    ? 'bg-slate-900 border-emerald-500/40 text-emerald-300 hover:bg-emerald-950/40'
                    : 'bg-rose-950/70 border-rose-500/50 text-rose-200'
                }`}
              >
                {boardConfig.playersCanMove ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              </button>
            </>
          )}
        </div>

        {/* Direita: Zoom + Ajustar + Chat */}
        <div className="flex items-center gap-1.5">
          <div className="inline-flex items-center bg-slate-950 border border-slate-800 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.35, Number((z - 0.15).toFixed(2))))}
              className="p-1 text-slate-300 hover:text-cyan-300"
              title="Diminuir zoom"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleFitToScreen}
              className="px-1.5 text-[11px] font-mono font-bold text-cyan-300 hover:text-white"
              title="Ajustar mapa inteiro à tela"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
              className="p-1 text-slate-300 hover:text-cyan-300"
              title="Aumentar zoom"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleChat}
            className={`hidden lg:flex items-center gap-1 px-2 py-1.5 rounded-lg border text-xs font-bold transition ${
              chatOpen
                ? 'bg-purple-600/25 border-purple-400/50 text-purple-200'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
            }`}
            title={chatOpen ? 'Recolher Rolador & Chat' : 'Mostrar Rolador & Chat'}
          >
            {chatOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenMobileRoller}
            className="lg:hidden px-2.5 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-bold flex items-center gap-1"
          >
            <Dices className="w-3.5 h-3.5" /> Chat
          </button>
        </div>
      </div>

      {/* ÁREA DO MAPA EM TELA CHEIA */}
      <div className="flex-1 relative min-h-0 overflow-hidden">
        {/* POPOVER FLUTUANTE DE CENAS */}
        {isGM && showScenesPanel && (
          <div className="absolute top-3 left-3 z-30 w-[calc(100%-1.5rem)] max-w-md bg-slate-900/95 backdrop-blur-xl border border-purple-500/50 rounded-2xl p-4 shadow-2xl space-y-3 max-h-[82%] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase text-purple-300 flex items-center gap-1.5">
                <Layers className="w-4 h-4" /> Cenas da Aventura ({scenes.length})
              </h3>
              <button onClick={() => setShowScenesPanel(false)} className="p-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const ok = await onCreateScene(newSceneName);
                if (ok) setNewSceneName('');
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={newSceneName}
                onChange={(e) => setNewSceneName(e.target.value)}
                placeholder="Nome da nova cena (ex.: Floresta, Chefe...)"
                className="flex-1 min-w-0 bg-slate-950 border border-slate-700 focus:border-purple-400 rounded-xl px-3 py-1.5 text-xs outline-none"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shrink-0 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Nova Cena
              </button>
            </form>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {scenes.map((sc) => {
                const isLiveScene = sc.id === activeScene?.id;
                const scTokenCount = allTokens.filter((t) => (t.sceneId || DEFAULT_SCENE_ID) === sc.id).length;
                const isRenaming = renamingSceneId === sc.id;
                return (
                  <div
                    key={sc.id}
                    className={`rounded-xl border p-2.5 flex items-center gap-2.5 transition ${
                      isLiveScene
                        ? 'bg-purple-950/50 border-purple-400 shadow-lg shadow-purple-950/40'
                        : 'bg-slate-950/85 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => { if (!isLiveScene) onSelectScene(sc.id); }}
                      className="w-16 h-11 rounded-lg bg-slate-900 border border-slate-700 overflow-hidden shrink-0 flex items-center justify-center"
                    >
                      {sc.mapImage ? (
                        <img src={sc.mapImage} alt={sc.name} className="w-full h-full object-cover" />
                      ) : (
                        <LayoutGrid className="w-5 h-5 text-cyan-500/40" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      {isRenaming ? (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            await onRenameScene(sc.id, renameSceneDraft);
                            setRenamingSceneId(null);
                          }}
                          className="flex gap-1"
                        >
                          <input
                            type="text"
                            autoFocus
                            value={renameSceneDraft}
                            onChange={(e) => setRenameSceneDraft(e.target.value)}
                            className="flex-1 min-w-0 bg-slate-900 border border-cyan-400 rounded px-2 py-0.5 text-xs outline-none"
                          />
                          <button type="submit" className="px-2 py-0.5 rounded bg-cyan-600 text-white text-[10px] font-bold">OK</button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => { if (!isLiveScene) onSelectScene(sc.id); }}
                          className="text-left w-full"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-black text-white truncate">{sc.name}</span>
                            {isLiveScene && (
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shrink-0">
                                AO VIVO
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {sc.gridSize || 60}px • {scTokenCount} token{scTokenCount === 1 ? '' : 's'}{sc.fogEnabled ? ' • Névoa' : ''}
                          </div>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {!isLiveScene && (
                        <button
                          type="button"
                          onClick={() => onSelectScene(sc.id)}
                          className="px-2 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-bold"
                        >
                          Ativar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => { setRenamingSceneId(sc.id); setRenameSceneDraft(sc.name); }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-300 hover:bg-slate-800"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {scenes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteScene(sc)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-950/60"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* POPOVER FLUTUANTE DE MAPA & GRADE ESTILO FOUNDRY VTT + ROLL20 */}
        {isGM && showMapPanel && (
          <div className="absolute top-3 left-3 z-30 w-[calc(100%-1.5rem)] max-w-md bg-slate-900/95 backdrop-blur-xl border border-amber-500/50 rounded-2xl p-4 shadow-2xl space-y-3 max-h-[84%] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase text-amber-300 flex items-center gap-1.5">
                <LayoutGrid className="w-4 h-4" /> Mapa & Grade (Foundry / Roll20)
              </h3>
              <button onClick={() => setShowMapPanel(false)} className="p-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Imagem de Mapa */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="text-[11px] font-bold uppercase text-cyan-300">Imagem de Cenário — {activeScene?.name}</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploadingMap}
                  onClick={() => mapFileRef.current?.click()}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadingMap ? 'Enviando...' : 'Enviar Imagem do PC'}</span>
                </button>
                {boardConfig.mapImage && (
                  <button
                    type="button"
                    onClick={async () => {
                      setMapUrlDraft('');
                      await onUpdateConfig({ mapImage: '', mapAspect: 0 });
                      showToast('Mapa removido desta cena.', 'info');
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Limpar
                  </button>
                )}
                <input
                  ref={mapFileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setUploadingMap(true);
                    try {
                      const { dataUrl, width, height } = await compressMapImageFile(f);
                      const aspect = Number((width / Math.max(1, height)).toFixed(4));
                      const ok = await onUpdateConfig({ mapImage: dataUrl, mapAspect: aspect });
                      if (ok) showToast(`Mapa salvo na cena "${activeScene?.name}"!`, 'success');
                    } catch {
                      showToast('Não foi possível ler essa imagem.', 'error');
                    } finally {
                      setUploadingMap(false);
                      e.target.value = '';
                    }
                  }}
                />
              </div>

              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={mapUrlDraft}
                  onChange={(e) => setMapUrlDraft(e.target.value)}
                  placeholder="Ou cole URL direta da imagem..."
                  className="flex-1 min-w-0 bg-slate-900 border border-slate-700 focus:border-cyan-400 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!mapUrlDraft.trim()) return;
                    const ok = await onUpdateConfig({ mapImage: mapUrlDraft.trim(), mapAspect: 0 });
                    if (ok) showToast('URL do mapa aplicada!', 'success');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-600 text-cyan-200 hover:text-white text-xs font-bold shrink-0"
                >
                  Aplicar
                </button>
              </div>
            </div>

            {/* AJUSTE DE GRADE ESTILO FOUNDRY VTT + ROLL20 */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase text-cyan-300">Grade 1:1 (1 qd = 1,5m)</span>
                <label className="flex items-center gap-1.5 text-xs text-slate-200 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(boardConfig.showGrid)}
                    onChange={(e) => onUpdateConfig({ showGrid: e.target.checked })}
                    className="accent-cyan-400"
                  />
                  Mostrar Grade
                </label>
              </div>

              {/* Botão Mágico Estilo Roll20: Alinhar 3x3 */}
              {hasMapImage && (
                <button
                  type="button"
                  onClick={() => {
                    setTool((prev) => (prev === 'align' ? 'move' : 'align'));
                    setShowMapPanel(false);
                    showToast('Clique e arraste um retângulo cobrindo exatamente 3×3 quadrados do mapa!', 'info');
                  }}
                  className={`w-full py-2 px-3 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 transition ${
                    tool === 'align'
                      ? 'bg-amber-600 border-amber-300 text-white shadow-lg'
                      : 'bg-gradient-to-r from-amber-600/25 to-orange-600/25 hover:from-amber-600/40 hover:to-orange-600/40 border-amber-400/60 text-amber-200'
                  }`}
                >
                  <Crosshair className="w-4 h-4" />
                  <span>Alinhar à Grade 3×3 (Estilo Roll20)</span>
                </button>
              )}

              {/* Tamanho do Quadrado (Foundry VTT) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Tamanho do Quadrado</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const v = Math.max(24, localGridSize - 1);
                        setLocalGridSize(v);
                        onUpdateConfig({ gridSize: v });
                      }}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center"
                    >-</button>
                    <span className="font-mono font-black text-cyan-300 w-12 text-center">{localGridSize}px</span>
                    <button
                      type="button"
                      onClick={() => {
                        const v = Math.min(180, localGridSize + 1);
                        setLocalGridSize(v);
                        onUpdateConfig({ gridSize: v });
                      }}
                      className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold flex items-center justify-center"
                    >+</button>
                  </div>
                </div>
                <input
                  type="range"
                  min={24}
                  max={160}
                  value={localGridSize}
                  onChange={(e) => setLocalGridSize(Number(e.target.value))}
                  onMouseUp={() => onUpdateConfig({ gridSize: localGridSize })}
                  onTouchEnd={() => onUpdateConfig({ gridSize: localGridSize })}
                  className="w-full accent-cyan-400"
                />
              </div>

              {/* Deslocamento Fino X / Y (Foundry VTT) */}
              {hasMapImage ? (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="uppercase font-bold">Deslocar X</span>
                      <span className="font-mono text-amber-300 font-bold">{localOffsetX}px</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => { const v = localOffsetX - 1; setLocalOffsetX(v); onUpdateConfig({ gridOffsetX: v }); }}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold"
                      >←</button>
                      <input
                        type="range"
                        min={-localGridSize}
                        max={localGridSize}
                        value={localOffsetX}
                        onChange={(e) => setLocalOffsetX(Number(e.target.value))}
                        onMouseUp={() => onUpdateConfig({ gridOffsetX: localOffsetX })}
                        onTouchEnd={() => onUpdateConfig({ gridOffsetX: localOffsetX })}
                        className="flex-1 min-w-0 accent-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => { const v = localOffsetX + 1; setLocalOffsetX(v); onUpdateConfig({ gridOffsetX: v }); }}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold"
                      >→</button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="uppercase font-bold">Deslocar Y</span>
                      <span className="font-mono text-amber-300 font-bold">{localOffsetY}px</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => { const v = localOffsetY - 1; setLocalOffsetY(v); onUpdateConfig({ gridOffsetY: v }); }}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold"
                      >↑</button>
                      <input
                        type="range"
                        min={-localGridSize}
                        max={localGridSize}
                        value={localOffsetY}
                        onChange={(e) => setLocalOffsetY(Number(e.target.value))}
                        onMouseUp={() => onUpdateConfig({ gridOffsetY: localOffsetY })}
                        onTouchEnd={() => onUpdateConfig({ gridOffsetY: localOffsetY })}
                        className="flex-1 min-w-0 accent-amber-400"
                      />
                      <button
                        type="button"
                        onClick={() => { const v = localOffsetY + 1; setLocalOffsetY(v); onUpdateConfig({ gridOffsetY: v }); }}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold"
                      >↓</button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="space-y-1">
                    <span className="text-[10px] uppercase text-slate-400 block">Colunas (Mapa Vazio)</span>
                    <input
                      type="number"
                      min={6}
                      max={40}
                      value={emptyCols}
                      onChange={(e) => onUpdateConfig({ cols: Math.max(6, Math.min(40, Number(e.target.value) || 20)) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold outline-none"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] uppercase text-slate-400 block">Linhas (Mapa Vazio)</span>
                    <input
                      type="number"
                      min={6}
                      max={30}
                      value={emptyRows}
                      onChange={(e) => onUpdateConfig({ rows: Math.max(6, Math.min(30, Number(e.target.value) || 14)) })}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs font-bold outline-none"
                    />
                  </label>
                </div>
              )}

              {/* Cor & Opacidade */}
              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] uppercase text-slate-400">Cor:</span>
                  {GRID_COLOR_PRESETS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      title={c.label}
                      onClick={() => onUpdateConfig({ gridColor: c.value })}
                      className={`w-4 h-4 rounded-full border-2 transition ${
                        boardConfig.gridColor === c.value ? 'border-amber-400 scale-110' : 'border-slate-600'
                      }`}
                      style={{ backgroundColor: c.value }}
                    />
                  ))}
                </div>
                <label className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <span>Opacidade</span>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    value={Math.round((boardConfig.gridOpacity ?? 0.32) * 100)}
                    onChange={(e) => onUpdateConfig({ gridOpacity: Number(e.target.value) / 100 })}
                    className="w-20 accent-cyan-400"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {/* POPOVER FLUTUANTE DE NÉVOA DE GUERRA (FOG OF WAR) */}
        {isGM && showFogPanel && (
          <div className="absolute top-3 left-3 z-30 w-[calc(100%-1.5rem)] max-w-sm bg-slate-900/95 backdrop-blur-xl border border-indigo-500/50 rounded-2xl p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase text-indigo-300 flex items-center gap-1.5">
                <EyeOff className="w-4 h-4" /> Névoa de Guerra — {activeScene?.name}
              </h3>
              <button onClick={() => setShowFogPanel(false)} className="p-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Ligar/Desligar Névoa */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-white">Ativar Névoa nesta Cena</div>
                <div className="text-[10px] text-slate-400">Tampa o mapa e revela ao se aproximar</div>
              </div>
              <button
                type="button"
                onClick={() => handleToggleFogEnabled(!fogEnabled)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition ${
                  fogEnabled
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-slate-800 hover:bg-indigo-600 text-slate-300 hover:text-white'
                }`}
              >
                {fogEnabled ? 'ATIVADA' : 'DESATIVADA'}
              </button>
            </div>

            {/* Modo da Névoa: Manter Explorado vs Modo Dungeon (Não Salvar Visão) */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="text-[11px] font-bold text-indigo-200">Comportamento ao Andar</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleToggleFogPersist(true)}
                  className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold transition ${
                    fogPersist
                      ? 'bg-cyan-600/30 border-cyan-400 text-cyan-200'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  Salvar Explorado
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleFogPersist(false)}
                  className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold transition ${
                    !fogPersist
                      ? 'bg-purple-600 border-purple-400 text-white shadow'
                      : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                  }`}
                >
                  Dungeon (Não Salvar)
                </button>
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                {fogPersist
                  ? 'Áreas por onde o grupo já passou continuam reveladas no mapa.'
                  : 'Modo Dungeon: só fica visível o que está ao alcance AGORA. Ao sair de uma sala, a névoa fecha atrás deles.'}
              </p>
            </div>

            {/* Raio de Visão por Proximidade */}
            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-cyan-300">Raio de Visão (Proximidade)</span>
                <span className="font-mono font-black text-white">
                  {visionRadius} qd ({formatMeters(visionRadius, cellMeters)})
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                value={visionRadius}
                onChange={(e) => onUpdateFog({ visionRadius: Number(e.target.value) })}
                className="w-full accent-indigo-400"
              />
              <p className="text-[10px] text-slate-400">
                Quando um Domador ou Digimon aliado se move, tudo nesse raio é revelado e inimigos ocultos aparecem!
              </p>
            </div>

            {/* Pincéis Manuais do Mestre */}
            {fogEnabled && (
              <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold text-slate-400">Pincel Manual do Mestre</span>
                  <div className="inline-flex bg-slate-900 rounded-lg p-0.5 border border-slate-800">
                    {[1, 3, 5].map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setFogBrushSize(b)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          fogBrushSize === b ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {b}×{b}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => { setTool(tool === 'fog-reveal' ? 'move' : 'fog-reveal'); setShowFogPanel(false); }}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                      tool === 'fog-reveal'
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-slate-900 hover:bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                    }`}
                  >
                    <Eraser className="w-3.5 h-3.5" /> Revelar Área
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTool(tool === 'fog-hide' ? 'move' : 'fog-hide'); setShowFogPanel(false); }}
                    className={`py-2 px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 ${
                      tool === 'fog-hide'
                        ? 'bg-indigo-600 border-indigo-400 text-white'
                        : 'bg-slate-900 hover:bg-indigo-950/60 border-indigo-500/40 text-indigo-300'
                    }`}
                  >
                    <Paintbrush className="w-3.5 h-3.5" /> Cobrir Área
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={handleResetAllFog}
                    className="py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-300"
                  >
                    Cobrir Tudo
                  </button>
                  <button
                    type="button"
                    onClick={handleRevealAllFog}
                    className="py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-bold text-cyan-300"
                  >
                    Revelar Tudo
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* BANNER DE FERRAMENTA ATIVA (ALINHAR 3X3 / PINCEL NÉVOA / RÉGUA) */}
        {tool !== 'move' && (
          <div className="absolute top-3 right-3 z-20 flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/95 border border-amber-400/70 text-[11px] font-bold text-amber-200 shadow-xl">
            {tool === 'align' && <><Crosshair className="w-3.5 h-3.5 text-amber-400" /> Arraste um quadrado cobrindo 3×3 células do mapa</>}
            {tool === 'ruler' && <><Ruler className="w-3.5 h-3.5 text-orange-400" /> Modo Régua (1 qd = 1,5m)</>}
            {tool === 'fog-reveal' && <><Eraser className="w-3.5 h-3.5 text-emerald-400" /> Pincel Revelar Névoa ({fogBrushSize}×{fogBrushSize})</>}
            {tool === 'fog-hide' && <><Paintbrush className="w-3.5 h-3.5 text-indigo-400" /> Pincel Cobrir Névoa ({fogBrushSize}×{fogBrushSize})</>}
            <button
              type="button"
              onClick={() => { setTool('move'); setRulerState(null); setAlignBox(null); }}
              className="ml-1 px-2 py-0.5 rounded-full bg-slate-800 hover:bg-slate-700 text-white text-[10px]"
            >
              Sair
            </button>
          </div>
        )}

        {/* VIEWPORT COM SCROLL, ZOOM E PAN */}
        <div
          ref={viewportRef}
          onWheel={(e) => {
            if (e.ctrlKey) {
              e.preventDefault();
              setZoom((z) => {
                const delta = e.deltaY < 0 ? 0.1 : -0.1;
                return Math.max(0.35, Math.min(2.2, Number((z + delta).toFixed(2))));
              });
            }
          }}
          className="w-full h-full overflow-auto flex items-center justify-center p-4"
        >
          <div
            ref={gridRef}
            onPointerDown={(e) => {
              if (tool === 'align' && isGM) {
                e.preventDefault();
                const { px, py } = clientToGrid(e.clientX, e.clientY);
                setAlignBox({ active: true, startPx: px, startPy: py, endPx: px, endPy: py });
                return;
              }
              if ((tool === 'fog-reveal' || tool === 'fog-hide') && isGM) {
                e.preventDefault();
                fogPaintActiveRef.current = true;
                const { gx, gy } = clientToGrid(e.clientX, e.clientY);
                applyFogBrushAt(gx, gy, tool);
                return;
              }
              if (tool === 'ruler') {
                e.preventDefault();
                const { gx, gy } = clientToGrid(e.clientX, e.clientY);
                setRulerState({ active: true, startX: gx, startY: gy, endX: gx, endY: gy });
                return;
              }
              if (e.target === e.currentTarget || e.target.dataset?.boardBg === 'true') {
                setSelectedTokenId(null);
                setShowTokenStatblock(false);
                if (viewportRef.current) {
                  setPanState({
                    startX: e.clientX,
                    startY: e.clientY,
                    scrollLeft: viewportRef.current.scrollLeft,
                    scrollTop: viewportRef.current.scrollTop
                  });
                }
              }
            }}
            className={`relative shrink-0 rounded-xl overflow-hidden border border-slate-700/80 shadow-2xl select-none ${
              tool === 'move' ? (panState ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-crosshair'
            }`}
            style={{
              width: `${boardWidth}px`,
              height: `${boardHeight}px`,
              background: hasMapImage
                ? '#050811'
                : 'radial-gradient(circle at center, #0e1a30 0%, #060a14 100%)',
              touchAction: tool === 'move' ? 'pan-x pan-y' : 'none'
            }}
          >
            {/* IMAGEM DO MAPA (PROPORÇÃO ORIGINAL TRAVADA) */}
            {boardConfig.mapImage && !mapImgError && (
              <img
                src={boardConfig.mapImage}
                alt={activeScene?.name || 'Mapa Tático'}
                data-board-bg="true"
                draggable={false}
                onLoad={(e) => {
                  const nw = e.currentTarget.naturalWidth;
                  const nh = e.currentTarget.naturalHeight;
                  if (nw > 0 && nh > 0) setDetectedAspect(Number((nw / nh).toFixed(4)));
                }}
                onError={() => {
                  setMapImgError(true);
                  showToast('A URL do mapa bloqueou exibição. Use "Enviar Imagem do PC".', 'error');
                }}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
              />
            )}

            {/* GRADE QUADRICULADA 1:1 (ESTILO FOUNDRY / ROLL20 COM OFFSET X/Y) */}
            {boardConfig.showGrid && (
              <svg
                data-board-bg="true"
                width={boardWidth}
                height={boardHeight}
                className="absolute inset-0 pointer-events-none z-10"
              >
                {Array.from({ length: cols + 2 }).map((_, i) => {
                  const x = ox + i * cellPx;
                  if (x < -1 || x > boardWidth + 1) return null;
                  return (
                    <line
                      key={`v-${i}`}
                      x1={x}
                      y1={0}
                      x2={x}
                      y2={boardHeight}
                      stroke={boardConfig.gridColor || '#22d3ee'}
                      strokeOpacity={boardConfig.gridOpacity ?? 0.32}
                      strokeWidth={1}
                    />
                  );
                })}
                {Array.from({ length: rows + 2 }).map((_, j) => {
                  const y = oy + j * cellPx;
                  if (y < -1 || y > boardHeight + 1) return null;
                  return (
                    <line
                      key={`h-${j}`}
                      x1={0}
                      y1={y}
                      x2={boardWidth}
                      y2={y}
                      stroke={boardConfig.gridColor || '#22d3ee'}
                      strokeOpacity={boardConfig.gridOpacity ?? 0.32}
                      strokeWidth={1}
                    />
                  );
                })}
              </svg>
            )}

            {/* CAIXA DE ALINHAMENTO 3×3 (ROLL20) */}
            {alignBox && (
              (() => {
                const bx = Math.min(alignBox.startPx, alignBox.endPx);
                const by = Math.min(alignBox.startPy, alignBox.endPy);
                const bw = Math.abs(alignBox.endPx - alignBox.startPx);
                const bh = Math.abs(alignBox.endPy - alignBox.startPy);
                return (
                  <div
                    className="absolute z-40 pointer-events-none border-2 border-amber-400 bg-amber-400/15"
                    style={{ left: `${bx}px`, top: `${by}px`, width: `${bw}px`, height: `${bh}px` }}
                  >
                    {/* Subdivisões internas 3×3 */}
                    <div className="w-full h-full grid grid-cols-3 grid-rows-3">
                      {Array.from({ length: 9 }).map((_, idx) => (
                        <div key={idx} className="border border-amber-300/60" />
                      ))}
                    </div>
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black whitespace-nowrap">
                      3×3 ({Math.round(((bw + bh) / 2) / 3 / zoom)}px/qd)
                    </div>
                  </div>
                );
              })()
            )}

            {/* DESTAQUE DE DESTINO + MEDIDOR AO ARRASTAR TOKEN */}
            {dragState && dragState.moved && (
              <>
                <div
                  className="absolute pointer-events-none rounded-lg border-2 border-cyan-400 bg-cyan-400/20 shadow-[0_0_16px_rgba(34,211,238,0.4)] z-10"
                  style={{
                    left: `${ox + dragState.curX * cellPx}px`,
                    top: `${oy + dragState.curY * cellPx}px`,
                    width: `${dragState.size * cellPx}px`,
                    height: `${dragState.size * cellPx}px`
                  }}
                />
                <svg width={boardWidth} height={boardHeight} className="absolute inset-0 pointer-events-none z-20">
                  <line
                    x1={ox + (dragState.origX + dragState.size / 2) * cellPx}
                    y1={oy + (dragState.origY + dragState.size / 2) * cellPx}
                    x2={ox + (dragState.curX + dragState.size / 2) * cellPx}
                    y2={oy + (dragState.curY + dragState.size / 2) * cellPx}
                    stroke="#22d3ee"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                  />
                </svg>
                {(() => {
                  const sq = Math.max(Math.abs(dragState.curX - dragState.origX), Math.abs(dragState.curY - dragState.origY));
                  if (sq === 0) return null;
                  return (
                    <div
                      className="absolute z-30 pointer-events-none -translate-x-1/2 -translate-y-full px-2 py-0.5 rounded-lg bg-slate-950/95 border border-cyan-400 text-[11px] font-black text-cyan-200 shadow-lg whitespace-nowrap"
                      style={{
                        left: `${ox + (dragState.curX + dragState.size / 2) * cellPx}px`,
                        top: `${Math.max(24, oy + dragState.curY * cellPx - 6)}px`
                      }}
                    >
                      {formatMeters(sq, cellMeters)} ({sq} qd)
                    </div>
                  );
                })()}
              </>
            )}

            {/* RÉGUA TÁTICA ATIVA */}
            {rulerState && (
              <>
                <svg width={boardWidth} height={boardHeight} className="absolute inset-0 pointer-events-none z-30">
                  <line
                    x1={ox + (rulerState.startX + 0.5) * cellPx}
                    y1={oy + (rulerState.startY + 0.5) * cellPx}
                    x2={ox + (rulerState.endX + 0.5) * cellPx}
                    y2={oy + (rulerState.endY + 0.5) * cellPx}
                    stroke="#fb923c"
                    strokeWidth="3"
                    strokeDasharray="7 5"
                  />
                  <circle cx={ox + (rulerState.startX + 0.5) * cellPx} cy={oy + (rulerState.startY + 0.5) * cellPx} r="5" fill="#22d3ee" />
                  <circle cx={ox + (rulerState.endX + 0.5) * cellPx} cy={oy + (rulerState.endY + 0.5) * cellPx} r="5" fill="#fb923c" />
                </svg>
                <div
                  className="absolute z-30 pointer-events-none -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-xl bg-slate-950/95 border border-orange-400 text-xs font-black text-orange-200 shadow-xl whitespace-nowrap"
                  style={{
                    left: `${ox + ((rulerState.startX + rulerState.endX) / 2 + 0.5) * cellPx}px`,
                    top: `${oy + ((rulerState.startY + rulerState.endY) / 2 + 0.5) * cellPx}px`
                  }}
                >
                  {formatMeters(rulerSquares, cellMeters)} • {rulerSquares} qd
                </div>
              </>
            )}

            {/* CAMADA DE NÉVOA DE GUERRA (FOG OF WAR — SVG MASK ULTRA-RÁPIDA) */}
            {fogEnabled && (
              <svg
                width={boardWidth}
                height={boardHeight}
                className="absolute inset-0 pointer-events-none z-[22]"
              >
                <defs>
                  <mask id={`fog-mask-${activeScene?.id || 'main'}`}>
                    <rect x="0" y="0" width={boardWidth} height={boardHeight} fill="white" />
                    {effectiveRevealedArray.map((cellKey) => {
                      const [cxStr, cyStr] = String(cellKey).split(',');
                      const cx = Number(cxStr);
                      const cy = Number(cyStr);
                      if (Number.isNaN(cx) || Number.isNaN(cy)) return null;
                      return (
                        <rect
                          key={cellKey}
                          x={ox + cx * cellPx - 1}
                          y={oy + cy * cellPx - 1}
                          width={cellPx + 2}
                          height={cellPx + 2}
                          rx={Math.max(2, cellPx * 0.14)}
                          fill="black"
                        />
                      );
                    })}
                  </mask>
                </defs>
                <rect
                  x="0"
                  y="0"
                  width={boardWidth}
                  height={boardHeight}
                  fill={isGM ? 'rgba(5, 8, 20, 0.54)' : 'rgba(4, 7, 15, 0.98)'}
                  mask={`url(#fog-mask-${activeScene?.id || 'main'})`}
                />
              </svg>
            )}

            {/* TOKENS DA CENA ATIVA */}
            {tokens.map((tk) => {
              const revealed = isTokenRevealedInFog(tk);
              // Para jogadores, inimigos dentro da névoa ficam completamente ocultos!
              if (!isGM && !revealed) return null;

              const tkKey = tk.tokenId || tk.id;
              const size = Math.max(1, Math.min(3, Number(tk.size) || 1));
              const isDragging = dragState?.tokenId === tkKey && dragState.moved;
              const isSelected = selectedTokenId === tkKey;
              const draggable = tool === 'move' && canDragToken(tk);

              const hpMax = Math.max(1, Number(tk.hpMax) || 1);
              const hpCur = Math.max(0, Number(tk.hp ?? hpMax));
              const hpPct = Math.max(0, Math.min(100, (hpCur / hpMax) * 100));
              const hpBarColor = hpPct > 50 ? 'bg-emerald-400' : hpPct > 25 ? 'bg-amber-400' : 'bg-rose-500';
              const hasPvin = Boolean(tk.showPvin && Number(tk.pvinMax) > 0);
              const pvinMax = Math.max(1, Number(tk.pvinMax) || 1);
              const pvinCur = Math.max(0, Number(tk.pvin ?? 0));
              const pvinPct = Math.max(0, Math.min(100, (pvinCur / pvinMax) * 100));

              const tokenPx = size * cellPx;
              const avatarPx = Math.max(20, Math.round(tokenPx * 0.7));

              const leftPx = isDragging
                ? dragState.px - tokenPx / 2
                : ox + (Number(tk.x) || 0) * cellPx;
              const topPx = isDragging
                ? dragState.py - tokenPx / 2
                : oy + (Number(tk.y) || 0) * cellPx;

              return (
                <div
                  key={tkKey}
                  onPointerDown={(e) => {
                    if (tool !== 'move') return;
                    e.stopPropagation();
                    if (!canDragToken(tk)) {
                      setSelectedTokenId(tkKey);
                      if (!isGM && tk.ownerId === user?.uid && boardConfig.playersCanMove === false) {
                        showToast('O Mestre travou o movimento dos jogadores temporariamente.', 'info');
                      }
                      return;
                    }
                    e.preventDefault();
                    const { px, py } = clientToGrid(e.clientX, e.clientY);
                    setDragState({
                      tokenId: tkKey,
                      origX: Number(tk.x) || 0,
                      origY: Number(tk.y) || 0,
                      curX: Number(tk.x) || 0,
                      curY: Number(tk.y) || 0,
                      size,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      px,
                      py,
                      moved: false
                    });
                  }}
                  style={{
                    left: `${leftPx}px`,
                    top: `${topPx}px`,
                    width: `${tokenPx}px`,
                    height: `${tokenPx}px`,
                    touchAction: draggable ? 'none' : 'auto',
                    zIndex: isDragging ? 40 : isSelected ? 28 : 24
                  }}
                  className={`absolute p-1 flex flex-col items-center justify-center transition-shadow ${
                    draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                  } ${isDragging ? 'scale-105 opacity-95' : ''} ${isGM && fogEnabled && !revealed ? 'opacity-65' : ''}`}
                >
                  {/* BARRAS DE PV E PVIN */}
                  <div className="w-[94%] -mt-2 mb-0.5 space-y-[2px] pointer-events-none z-10 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    <div className="relative h-2.5 w-full rounded-full bg-slate-950/95 border border-slate-700/90 overflow-hidden">
                      <div className={`h-full ${hpBarColor} transition-all duration-300`} style={{ width: `${hpPct}%` }} />
                      {Number(tk.hpTemp) > 0 && (
                        <div className="absolute inset-y-0 right-0 w-1.5 bg-sky-300" title={`PVT: ${tk.hpTemp}`} />
                      )}
                      <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black text-white leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,1)]">
                        {hpCur}/{hpMax}{Number(tk.hpTemp) > 0 ? `+${tk.hpTemp}` : ''}
                      </span>
                    </div>
                    {hasPvin && (
                      <div className="relative h-2 w-full rounded-full bg-slate-950/95 border border-cyan-500/60 overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-cyan-500 to-sky-300 transition-all duration-300" style={{ width: `${pvinPct}%` }} />
                        <span className="absolute inset-0 flex items-center justify-center text-[7px] font-black text-white leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,1)]">
                          {pvinCur}/{pvinMax}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* AVATAR CIRCULAR */}
                  <div
                    className={`relative rounded-full overflow-hidden flex items-center justify-center bg-slate-900 shadow-lg shrink-0 ${
                      isSelected ? 'ring-2 ring-white ring-offset-2 ring-offset-slate-950' : ''
                    } ${hpCur === 0 ? 'grayscale opacity-60' : ''}`}
                    style={{
                      width: `${avatarPx}px`,
                      height: `${avatarPx}px`,
                      border: `3px ${isGM && fogEnabled && !revealed ? 'dashed' : 'solid'} ${tk.color || '#22d3ee'}`,
                      boxShadow: `0 0 12px ${(tk.color || '#22d3ee')}66`
                    }}
                  >
                    <TokenAvatar name={tk.name} photo={tk.photo} isDigimon={Boolean(tk.isDigimon)} />
                    {hpCur === 0 && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <Skull className="w-4 h-4 text-rose-400" />
                      </div>
                    )}
                    {isGM && fogEnabled && !revealed && (
                      <div title="Oculto dos jogadores pela névoa" className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-indigo-950/90 border border-indigo-400 text-indigo-200">
                        <EyeOff className="w-2.5 h-2.5" />
                      </div>
                    )}
                  </div>

                  {/* NOME DO TOKEN */}
                  <div className="max-w-full px-1.5 py-[1px] -mb-1 rounded bg-slate-950/90 border border-slate-700/80 text-[9px] font-bold text-white truncate pointer-events-none shadow">
                    {tk.name}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* BARRA FLUTUANTE DO TOKEN SELECIONADO (+ ATAQUES DO BESTIÁRIO COM ROLAGEM 1-CLIQUE!) */}
        {selectedToken && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-1.5rem)] max-w-2xl bg-slate-900/95 backdrop-blur-xl border border-cyan-500/50 rounded-2xl p-3 shadow-2xl space-y-2.5 max-h-[65%] overflow-y-auto">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div
                  className="w-9 h-9 rounded-full overflow-hidden bg-slate-950 flex items-center justify-center shrink-0"
                  style={{ border: `2.5px solid ${selectedToken.color || '#22d3ee'}` }}
                >
                  <TokenAvatar name={selectedToken.name} photo={selectedToken.photo} isDigimon={Boolean(selectedToken.isDigimon)} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs sm:text-sm font-black text-white truncate">{selectedToken.name}</span>
                    {selectedTokenBestiary && (
                      <>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 font-bold">
                          CA {selectedTokenBestiary.armor}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 font-bold">
                          ND {selectedTokenBestiary.nd}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300 font-bold">
                          {selectedTokenBestiary.speed}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {isGM && selectedTokenBestiary && (
                  <button
                    type="button"
                    onClick={() => setShowTokenStatblock((p) => !p)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-bold flex items-center gap-1 ${
                      showTokenStatblock
                        ? 'bg-orange-600 border-orange-400 text-white'
                        : 'bg-orange-950/60 hover:bg-orange-900/70 border-orange-500/40 text-orange-200'
                    }`}
                  >
                    <Swords className="w-3.5 h-3.5" /> Ataques ({selectedTokenBestiary.attacks?.length || 0})
                  </button>
                )}

                {canControlToken(selectedToken) && (
                  <>
                    <div className="inline-flex bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                      {[1, 2, 3].map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => onUpsertToken({ ...selectedToken, size: sz })}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            (selectedToken.size || 1) === sz ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {sz}x{sz}
                        </button>
                      ))}
                    </div>

                    {isGM && fogEnabled && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextVision = !isAllyVisionToken(selectedToken);
                          onUpsertToken({ ...selectedToken, hasVision: nextVision });
                          if (nextVision) revealAroundToken({ ...selectedToken, hasVision: true });
                        }}
                        title="Define se este token revela névoa ao se mover"
                        className={`px-2 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 ${
                          isAllyVisionToken(selectedToken)
                            ? 'bg-indigo-600/30 border-indigo-400 text-indigo-200'
                            : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}
                      >
                        <Eye className="w-3 h-3" /> Visão
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => tokenPhotoRef.current?.click()}
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold flex items-center gap-1"
                    >
                      <Camera className="w-3.5 h-3.5" /> Foto
                    </button>
                    <input
                      ref={tokenPhotoRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          const compressed = await compressImageFile(f, 180);
                          onUpsertToken({ ...selectedToken, photo: compressed });
                        } catch {
                          showToast('Erro ao carregar foto do token.', 'error');
                        }
                        e.target.value = '';
                      }}
                    />

                    <button
                      type="button"
                      onClick={() => { onDeleteToken(selectedToken); setSelectedTokenId(null); }}
                      className="px-2 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-800 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                <button onClick={() => setSelectedTokenId(null)} className="p-1 text-slate-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* STATBLOCK & ROLAGEM DIRETA DO INIMIGO DO BESTIÁRIO */}
            {isGM && showTokenStatblock && selectedTokenBestiary && (
              <div className="bg-slate-950/95 border border-orange-500/35 rounded-xl p-2.5 space-y-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-bold">{selectedTokenBestiary.type}</span>
                  <span className="px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-200 font-bold">{selectedTokenBestiary.element}</span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">
                    FOR {selectedTokenBestiary.attrs?.forca ?? 0} • ESP {selectedTokenBestiary.attrs?.espirito ?? 0} • AGI {selectedTokenBestiary.attrs?.agilidade ?? 0} • RES {selectedTokenBestiary.attrs?.resistencia ?? 0}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-200 font-bold">CD {selectedTokenBestiary.cd}</span>
                  {selectedTokenBestiary.xp && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 font-bold">{selectedTokenBestiary.xp}</span>
                  )}
                </div>

                {(selectedTokenBestiary.attacks || []).length > 0 && (
                  <div className="space-y-1.5">
                    {selectedTokenBestiary.attacks.map((atk) => (
                      <div key={atk.id} className="bg-slate-900/90 border border-slate-800 rounded-lg p-2 flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-white">{atk.name}</span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300">{atk.rollFormula}</span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-orange-500/15 text-orange-300">{atk.damageFormula}</span>
                            {atk.cooldown && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-200 font-semibold">
                                Recarga: {atk.cooldown}
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400">({atk.action})</span>
                          </div>
                          {atk.desc && <p className="text-[10px] text-slate-300 mt-1 leading-relaxed">{atk.desc}</p>}
                        </div>
                        <div className="flex items-center gap-1 shrink-0 pt-0.5">
                          <button
                            type="button"
                            onClick={() => onRollBestiaryAction?.(selectedToken.name, atk, 'hit')}
                            className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-bold"
                          >
                            Acerto
                          </button>
                          <button
                            type="button"
                            onClick={() => onRollBestiaryAction?.(selectedToken.name, atk, 'damage')}
                            className="px-2.5 py-1 rounded bg-orange-600 hover:bg-orange-500 text-white text-[10px] font-bold"
                          >
                            Dano
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {(selectedTokenBestiary.passives || []).length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-slate-800">
                    {selectedTokenBestiary.passives.map((p) => (
                      <div key={p.id} className="text-[10px] text-slate-300 leading-relaxed">
                        <strong className="text-amber-300">{p.name}:</strong> {p.desc}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {canControlToken(selectedToken) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-800">
                {/* PV */}
                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-1 text-xs">
                    <span className="font-bold text-emerald-400 flex items-center gap-1">
                      <Heart className="w-3 h-3" /> PV
                    </span>
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        value={selectedToken.hp ?? 0}
                        onChange={(e) => onUpsertToken({ ...selectedToken, hp: Math.max(0, Number(e.target.value) || 0) })}
                        className="w-12 bg-slate-900 border border-slate-700 rounded px-1 py-0.5 text-center font-black text-white outline-none"
                      />
                      <span className="text-slate-500">/</span>
                      <input
                        type="number"
                        min={1}
                        value={selectedToken.hpMax ?? 1}
                        onChange={(e) => onUpsertToken({ ...selectedToken, hpMax: Math.max(1, Number(e.target.value) || 1) })}
                        className="w-12 bg-slate-900 border border-slate-700 rounded px-1 py-0.5 text-center font-bold text-slate-300 outline-none"
                      />
                      <label className="ml-1 text-[10px] text-sky-300 flex items-center gap-0.5">
                        PVT:
                        <input
                          type="number"
                          min={0}
                          value={selectedToken.hpTemp ?? 0}
                          onChange={(e) => onUpsertToken({ ...selectedToken, hpTemp: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-10 bg-slate-900 border border-sky-500/40 rounded px-1 py-0.5 text-center font-bold outline-none"
                        />
                      </label>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {[-10, -5, -1, 1, 5, 10].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => onUpsertToken({
                          ...selectedToken,
                          hp: Math.max(0, Math.min(Number(selectedToken.hpMax) || 999, (Number(selectedToken.hp) || 0) + d))
                        })}
                        className={`px-1.5 py-0.5 rounded text-[11px] font-bold border ${
                          d < 0 ? 'bg-rose-950/60 border-rose-500/30 text-rose-300' : 'bg-emerald-950/60 border-emerald-500/30 text-emerald-300'
                        }`}
                      >
                        {d > 0 ? `+${d}` : d}
                      </button>
                    ))}
                  </div>
                </div>

                {/* PVin + Cor */}
                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-1 text-xs">
                    <label className="font-bold text-cyan-400 flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedToken.showPvin)}
                        onChange={(e) => onUpsertToken({
                          ...selectedToken,
                          showPvin: e.target.checked,
                          pvinMax: e.target.checked && !(Number(selectedToken.pvinMax) > 0) ? 20 : selectedToken.pvinMax,
                          pvin: e.target.checked && !(Number(selectedToken.pvinMax) > 0) ? 20 : selectedToken.pvin
                        })}
                        className="accent-cyan-400"
                      />
                      <Sparkles className="w-3 h-3" /> PVin
                    </label>
                    {selectedToken.showPvin && (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          value={selectedToken.pvin ?? 0}
                          onChange={(e) => onUpsertToken({ ...selectedToken, pvin: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-11 bg-slate-900 border border-cyan-500/40 rounded px-1 py-0.5 text-center font-black text-cyan-200 outline-none"
                        />
                        <span className="text-slate-500">/</span>
                        <input
                          type="number"
                          min={1}
                          value={selectedToken.pvinMax ?? 20}
                          onChange={(e) => onUpsertToken({ ...selectedToken, pvinMax: Math.max(1, Number(e.target.value) || 1) })}
                          className="w-11 bg-slate-900 border border-slate-700 rounded px-1 py-0.5 text-center font-bold text-slate-300 outline-none"
                        />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    {selectedToken.showPvin ? (
                      <div className="flex gap-1">
                        {[-5, -1, 1, 5].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => onUpsertToken({
                              ...selectedToken,
                              pvin: Math.max(0, Math.min(Number(selectedToken.pvinMax) || 99, (Number(selectedToken.pvin) || 0) + d))
                            })}
                            className={`px-1.5 py-0.5 rounded text-[11px] font-bold border ${
                              d < 0 ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300'
                            }`}
                          >
                            {d > 0 ? `+${d}` : d}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <span className="text-[10px] text-slate-500">Ative PVin</span>
                    )}
                    <div className="flex items-center gap-1">
                      {TOKEN_COLOR_PRESETS.map((c) => (
                        <button
                          key={c.value}
                          type="button"
                          title={c.label}
                          onClick={() => onUpsertToken({ ...selectedToken, color: c.value })}
                          className={`w-4 h-4 rounded-full border ${
                            selectedToken.color === c.value ? 'border-white scale-125' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: c.value }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================================================================== */}
      {/* MODAL: BESTIÁRIO OFICIAL AO VIVO (MESTRE PUXA DIRETO PARA O MAPA)  */}
      {/* ================================================================== */}
      {isGM && showBestiaryModal && (
        <div className="fixed inset-0 z-[55] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/50 rounded-2xl max-w-3xl w-full p-5 space-y-3.5 shadow-2xl max-h-[88vh] flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-rose-300 flex items-center gap-2">
                  <BookMarked className="w-5 h-5 text-rose-400" /> Bestiário Oficial (Google Sheets Ao Vivo)
                </h3>
                <p className="text-[11px] text-slate-400">
                  {bestiary.length} criaturas sincronizadas{bestiaryLastSync ? ` às ${bestiaryLastSync}` : ''} • Atualiza automaticamente ao adicionar novas fichas na planilha
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isSyncingBestiary}
                  onClick={onSyncBestiary}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingBestiary ? 'animate-spin' : ''}`} />
                  {isSyncingBestiary ? 'Atualizando...' : 'Atualizar Agora'}
                </button>
                <button onClick={() => setShowBestiaryModal(false)} className="text-slate-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Filtros de Estágio + Busca */}
            <div className="flex flex-wrap items-center gap-1.5">
              {['Todos', 'Bebê', 'Rookie', 'Champion', 'Ultimate', 'Mega'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setBestiaryStageFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition ${
                    bestiaryStageFilter === st
                      ? 'bg-rose-600 border-rose-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {st}
                  {st !== 'Todos' && (
                    <span className="ml-1 text-[10px] opacity-75">
                      ({bestiary.filter((b) => b.stage === st).length})
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                autoFocus
                value={bestiarySearch}
                onChange={(e) => setBestiarySearch(e.target.value)}
                placeholder="Pesquisar criatura por nome, elemento, tipo ou ND..."
                className="w-full bg-slate-950 border border-slate-700 focus:border-rose-400 rounded-xl pl-9 pr-3 py-2 text-xs outline-none"
              />
            </div>

            {/* Lista de Criaturas */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {isSyncingBestiary && bestiary.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-400 flex flex-col items-center gap-2">
                  <RefreshCw className="w-6 h-6 text-rose-400 animate-spin" />
                  <span>Carregando criaturas da planilha do Bestiário...</span>
                </div>
              ) : filteredBestiary.length === 0 ? (
                <div className="text-center py-10 text-xs text-slate-500">
                  Nenhuma criatura encontrada com esse filtro.
                </div>
              ) : (
                filteredBestiary.map((cr) => {
                  const isExp = expandedBestiaryId === cr.id;
                  return (
                    <div key={cr.id} className="bg-slate-950/90 border border-slate-800 hover:border-rose-500/40 rounded-xl p-3 space-y-2 transition">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-11 h-11 rounded-full overflow-hidden bg-slate-900 border-2 border-rose-500/60 flex items-center justify-center shrink-0">
                            <TokenAvatar name={cr.name} photo="" isDigimon />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-sm font-black text-white">{cr.name}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-200 font-bold">{cr.stage}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 font-bold">ND {cr.nd}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200">{cr.type}</span>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-200">{cr.element}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap gap-x-2.5 gap-y-0.5">
                              <span><strong className="text-emerald-400">PV {cr.hpMax}</strong></span>
                              <span><strong className="text-cyan-300">CA {cr.armor}</strong></span>
                              <span>Desl. {cr.speed}</span>
                              <span>CD {cr.cd}</span>
                              {cr.xp && <span className="text-amber-300">{cr.xp}</span>}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setExpandedBestiaryId(isExp ? null : cr.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold"
                          >
                            {isExp ? 'Ocultar' : 'Detalhes'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSpawnBestiaryCreature(cr)}
                            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500 text-white text-xs font-extrabold shadow"
                          >
                            + Colocar no Mapa
                          </button>
                        </div>
                      </div>

                      {isExp && (
                        <div className="pt-2 border-t border-slate-800 space-y-2 text-[11px]">
                          <div className="flex flex-wrap gap-2 text-slate-300">
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">FOR {cr.attrs?.forca ?? 0}</span>
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">ESP {cr.attrs?.espirito ?? 0}</span>
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">AGI {cr.attrs?.agilidade ?? 0}</span>
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">RES {cr.attrs?.resistencia ?? 0}</span>
                            <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800">Prof. {cr.proficiency}</span>
                          </div>
                          {cr.attacks.length > 0 && (
                            <div className="space-y-1">
                              <div className="text-[10px] uppercase font-bold text-orange-300">Ataques</div>
                              {cr.attacks.map((atk) => (
                                <div key={atk.id} className="bg-slate-900/90 border border-slate-800 rounded-lg p-2">
                                  <span className="font-bold text-white">{atk.name}</span>
                                  <span className="ml-2 font-mono text-cyan-300">{atk.rollFormula}</span>
                                  <span className="ml-2 font-mono text-orange-300">{atk.damageFormula}</span>
                                  {atk.cooldown && <span className="ml-2 text-purple-300">[Recarga: {atk.cooldown}]</span>}
                                  <span className="ml-2 text-slate-400">({atk.action})</span>
                                  {atk.desc && <p className="text-[10px] text-slate-400 mt-0.5">{atk.desc}</p>}
                                </div>
                              ))}
                            </div>
                          )}
                          {cr.passives.length > 0 && (
                            <div className="space-y-1">
                              <div className="text-[10px] uppercase font-bold text-amber-300">Passivas & Especiais</div>
                              {cr.passives.map((p) => (
                                <div key={p.id} className="text-[10px] text-slate-300">
                                  <strong className="text-amber-200">{p.name}:</strong> {p.desc}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: IMPORTAR TOKENS DAS FICHAS OU CRIAR TOKEN PERSONALIZADO */}
      {showAddModal && (
        <div className="fixed inset-0 z-[55] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-cyan-500/40 rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-cyan-300 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-emerald-400" /> Tokens na Cena: {activeScene?.name}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setAddTab('sheets')}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  addTab === 'sheets' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {isGM ? 'Fichas da Mesa' : 'Minhas Fichas (Domador/Digimon)'}
              </button>
              <button
                type="button"
                onClick={() => setAddTab('custom')}
                className={`py-2 rounded-lg text-xs font-bold transition ${
                  addTab === 'custom' ? 'bg-orange-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {isGM ? 'Criar NPC / Customizado' : 'Token Personalizado'}
              </button>
            </div>

            {addTab === 'sheets' ? (
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {availableSheetsForImport.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    Nenhuma ficha encontrada nesta mesa ainda. Crie ou importe sua ficha no Painel da Mesa primeiro!
                  </p>
                ) : (
                  availableSheetsForImport.map((sh) => {
                    const tamerPreview = computeSheetTokenStats(sh, 'tamer', 0);
                    const digi0Preview = computeSheetTokenStats(sh, 'digimon', 0);
                    return (
                      <div key={sh.id} className="bg-slate-950/90 border border-slate-800 rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-black text-white truncate">
                              {tamerPreview.name} & {digi0Preview.name}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Domador: PV {tamerPreview.hp}/{tamerPreview.hpMax} • PVin {tamerPreview.pvin}/{tamerPreview.pvinMax} | Digimon: PV {digi0Preview.hp}/{digi0Preview.hpMax}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleImportSheetToken(sh, 'tamer', 0)}
                            className="flex-1 py-1.5 px-3 rounded-lg bg-cyan-600/25 hover:bg-cyan-600/40 border border-cyan-500/50 text-cyan-200 text-xs font-bold"
                          >
                            + Domador ({tamerPreview.name})
                          </button>
                          <button
                            type="button"
                            onClick={() => handleImportSheetToken(sh, 'digimon', 0)}
                            className="flex-1 py-1.5 px-3 rounded-lg bg-orange-600/25 hover:bg-orange-600/40 border border-orange-500/50 text-orange-200 text-xs font-bold"
                          >
                            + Digimon ({digi0Preview.name})
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <form onSubmit={handleCreateCustomToken} className="flex-1 overflow-y-auto space-y-3 pr-1">
                {digimonCatalog.length > 0 && (
                  <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 space-y-2">
                    <label className="text-[10px] uppercase font-bold text-orange-300 flex items-center gap-1">
                      <Search className="w-3 h-3" /> Puxar Digimon do Catálogo Oficial (preenche nome & arte)
                    </label>
                    <input
                      type="text"
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      placeholder="Buscar Digimon (ex.: Devimon, Ogremon, Greymon...)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs outline-none"
                    />
                    {catalogSearch.trim() && (
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                        {filteredCatalog.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            onClick={() => {
                              setCustomToken((prev) => ({
                                ...prev,
                                name: d.name,
                                photo: d.photo || '',
                                isDigimon: true
                              }));
                              setCatalogSearch('');
                            }}
                            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-orange-600 text-[11px] font-bold text-slate-200 hover:text-white"
                          >
                            {d.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2">
                    <label className="text-[10px] uppercase text-slate-400 font-bold">Nome do Token</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex.: Devimon, Guardião, NPC..."
                      value={customToken.name}
                      onChange={(e) => setCustomToken({ ...customToken, name: e.target.value })}
                      className="mt-1 w-full bg-slate-950 border border-slate-700 focus:border-cyan-400 rounded-xl px-3 py-1.5 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-slate-400 font-bold">Tamanho</label>
                    <select
                      value={customToken.size}
                      onChange={(e) => setCustomToken({ ...customToken, size: Number(e.target.value) })}
                      className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs outline-none"
                    >
                      <option value={1}>1x1 (1,5m)</option>
                      <option value={2}>2x2 (3m • Grande)</option>
                      <option value={3}>3x3 (4,5m • Chefe)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div>
                    <label className="text-[10px] uppercase text-emerald-400 font-bold">PV Atual</label>
                    <input
                      type="number"
                      min={0}
                      value={customToken.hp}
                      onChange={(e) => setCustomToken({ ...customToken, hp: Number(e.target.value) || 0 })}
                      className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-emerald-400 font-bold">PV Máximo</label>
                    <input
                      type="number"
                      min={1}
                      value={customToken.hpMax}
                      onChange={(e) => {
                        const v = Math.max(1, Number(e.target.value) || 1);
                        setCustomToken({ ...customToken, hpMax: v, hp: v });
                      }}
                      className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-cyan-400 font-bold">PVin Atual</label>
                    <input
                      type="number"
                      min={0}
                      value={customToken.pvin}
                      onChange={(e) => setCustomToken({ ...customToken, pvin: Number(e.target.value) || 0, showPvin: true })}
                      className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase text-cyan-400 font-bold">PVin Máx</label>
                    <input
                      type="number"
                      min={0}
                      value={customToken.pvinMax}
                      onChange={(e) => {
                        const v = Math.max(0, Number(e.target.value) || 0);
                        setCustomToken({ ...customToken, pvinMax: v, pvin: v, showPvin: v > 0 });
                      }}
                      className="mt-1 w-full bg-slate-950 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs font-bold outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => customPhotoRef.current?.click()}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-bold flex items-center gap-1"
                    >
                      <Camera className="w-3.5 h-3.5" /> {customToken.photo ? 'Foto Carregada ✓' : 'Enviar Foto (opcional)'}
                    </button>
                    <input
                      ref={customPhotoRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          const dataUrl = await compressImageFile(f, 180);
                          setCustomToken((prev) => ({ ...prev, photo: dataUrl }));
                        } catch {
                          showToast('Erro ao carregar imagem.', 'error');
                        }
                        e.target.value = '';
                      }}
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] uppercase text-slate-400">Cor:</span>
                    {TOKEN_COLOR_PRESETS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        title={c.label}
                        onClick={() => setCustomToken({ ...customToken, color: c.value })}
                        className={`w-5 h-5 rounded-full border-2 ${
                          customToken.color === c.value ? 'border-white scale-110' : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: c.value }}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-rose-600 hover:from-orange-500 hover:to-rose-500 text-white text-xs font-extrabold shadow"
                >
                  Colocar Token no Tabuleiro
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

