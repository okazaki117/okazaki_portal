/* ============================================
   設定ファイル
   APIエンドポイントなどの設定を管理
============================================ */

const CONFIG = {
    // Google Apps Script WebアプリのURL
    // 設定画面から変更可能（localStorageに保存）
    API_URL: '',

    // ローカルストレージのキー
    STORAGE_KEYS: {
        API_URL: 'portal_api_url',
        MEMOS: 'portal_memos',
        WISHES: 'portal_wishes',
        SHOPPING: 'portal_shopping',
        LAST_SYNC: 'portal_last_sync'
    },

    // キャッシュの有効期限（ミリ秒）
    // 5分間はローカルキャッシュを使用
    CACHE_DURATION: 5 * 60 * 1000,

    // デバッグモード
    // trueにするとコンソールにログを出力
    DEBUG: true
};

/**
 * 設定を初期化
 * localStorageから保存済みの設定を読み込む
 */
function initConfig() {
    const savedUrl = localStorage.getItem(CONFIG.STORAGE_KEYS.API_URL);
    if (savedUrl) {
        CONFIG.API_URL = savedUrl;
    }
}

/**
 * API URLを保存
 * @param {string} url - Google Apps ScriptのWebアプリURL
 */
function saveApiUrl(url) {
    CONFIG.API_URL = url;
    localStorage.setItem(CONFIG.STORAGE_KEYS.API_URL, url);
}

/**
 * デバッグログを出力
 * @param {...any} args - ログ引数
 */
function debugLog(...args) {
    if (CONFIG.DEBUG) {
        console.log('[Portal]', ...args);
    }
}

// 設定を初期化
initConfig();
