/* ============================================
   家族ポータル - メインアプリケーション

   機能:
   - ページナビゲーション
   - 共有メモの管理
   - やりたいことリストの管理
   - 買い物リストの管理
   - Google Apps Scriptとの連携
============================================ */

/* ============================================
   グローバル状態
============================================ */
const state = {
    currentPage: 'portal',      // 現在表示中のページ
    currentYear: new Date().getFullYear(),  // やりたいことリストの表示年
    memos: [],                  // メモデータ
    wishes: [],                 // やりたいことデータ
    shopping: [],               // 買い物リストデータ
    wishFilter: 'all',          // やりたいことのフィルター
    shoppingFilter: 'active'    // 買い物リストのフィルター
};

/* ============================================
   DOM要素の参照
============================================ */
const elements = {
    // ヘッダー
    backBtn: document.getElementById('back-btn'),
    pageTitle: document.getElementById('page-title'),
    refreshBtn: document.getElementById('refresh-btn'),

    // ページ
    pages: document.querySelectorAll('.page'),

    // ポータル
    pinnedList: document.getElementById('pinned-list'),

    // メモ
    memoInput: document.getElementById('memo-input'),
    memoPinCheck: document.getElementById('memo-pin-check'),
    memoAddBtn: document.getElementById('memo-add-btn'),
    memoList: document.getElementById('memo-list'),

    // やりたいこと
    prevYear: document.getElementById('prev-year'),
    nextYear: document.getElementById('next-year'),
    currentYear: document.getElementById('current-year'),
    wishInput: document.getElementById('wish-input'),
    wishAddBtn: document.getElementById('wish-add-btn'),
    wishList: document.getElementById('wish-list'),

    // 買い物
    shoppingInput: document.getElementById('shopping-input'),
    shoppingAddBtn: document.getElementById('shopping-add-btn'),
    shoppingList: document.getElementById('shopping-list'),

    // 設定
    apiUrl: document.getElementById('api-url'),
    saveSettings: document.getElementById('save-settings'),
    clearCache: document.getElementById('clear-cache'),

    // UI
    loading: document.getElementById('loading'),
    toast: document.getElementById('toast')
};

/* ============================================
   ユーティリティ関数
============================================ */

/**
 * ローディング表示を切り替え
 * @param {boolean} show - 表示するかどうか
 */
function showLoading(show) {
    elements.loading.classList.toggle('hidden', !show);
}

/**
 * トースト通知を表示
 * @param {string} message - 表示するメッセージ
 * @param {number} duration - 表示時間（ミリ秒）
 */
function showToast(message, duration = 2000) {
    elements.toast.textContent = message;
    elements.toast.classList.remove('hidden');

    setTimeout(() => {
        elements.toast.classList.add('hidden');
    }, duration);
}

/**
 * 日時を読みやすい形式にフォーマット
 * @param {string|Date} date - 日時
 * @returns {string} フォーマットされた日時文字列
 */
function formatDate(date) {
    const d = new Date(date);
    const now = new Date();
    const diff = now - d;

    // 24時間以内なら相対時間
    if (diff < 24 * 60 * 60 * 1000) {
        const hours = Math.floor(diff / (60 * 60 * 1000));
        if (hours < 1) {
            const minutes = Math.floor(diff / (60 * 1000));
            return minutes < 1 ? 'たった今' : `${minutes}分前`;
        }
        return `${hours}時間前`;
    }

    // それ以外は日付表示
    const month = d.getMonth() + 1;
    const day = d.getDate();
    return `${month}/${day}`;
}

/**
 * 一意のIDを生成
 * @returns {string} UUID形式のID
 */
function generateId() {
    return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

/* ============================================
   ページナビゲーション
============================================ */

/**
 * ページを切り替え
 * @param {string} pageName - 遷移先のページ名
 */
function navigateTo(pageName) {
    // 現在のページを非表示
    elements.pages.forEach(page => page.classList.remove('active'));

    // 新しいページを表示
    const newPage = document.getElementById(`page-${pageName}`);
    if (newPage) {
        newPage.classList.add('active');
        state.currentPage = pageName;
    }

    // ヘッダーを更新
    updateHeader(pageName);

    // ページに応じたデータ読み込み
    loadPageData(pageName);

    debugLog('Navigate to:', pageName);
}

/**
 * ヘッダーを更新
 * @param {string} pageName - 現在のページ名
 */
function updateHeader(pageName) {
    const titles = {
        portal: '家族ポータル',
        memo: '共有メモ',
        wishlist: '今年やりたいこと',
        shopping: '買い物リスト',
        settings: '設定'
    };

    elements.pageTitle.textContent = titles[pageName] || '家族ポータル';

    // 戻るボタンの表示/非表示
    if (pageName === 'portal') {
        elements.backBtn.classList.add('hidden');
    } else {
        elements.backBtn.classList.remove('hidden');
    }
}

/**
 * ページに応じたデータを読み込み
 * @param {string} pageName - ページ名
 */
function loadPageData(pageName) {
    switch (pageName) {
        case 'portal':
            loadPinnedMemos();
            break;
        case 'memo':
            loadMemos();
            break;
        case 'wishlist':
            loadWishes();
            break;
        case 'shopping':
            loadShopping();
            break;
        case 'settings':
            loadSettings();
            break;
    }
}

/* ============================================
   API通信
============================================ */

/**
 * APIにリクエストを送信
 * @param {string} action - アクション名
 * @param {object} data - 送信するデータ
 * @returns {Promise<object>} レスポンスデータ
 */
async function apiRequest(action, data = {}) {
    if (!CONFIG.API_URL) {
        debugLog('API URL not configured, using local storage');
        return null;
    }

    try {
        const url = new URL(CONFIG.API_URL);
        url.searchParams.set('action', action);

        const response = await fetch(url.toString(), {
            method: 'POST',
            mode: 'cors',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        debugLog('API Response:', action, result);
        return result;

    } catch (error) {
        debugLog('API Error:', error);
        showToast('通信エラーが発生しました');
        return null;
    }
}

/* ============================================
   データ永続化（ローカルストレージ）
   API未設定時のフォールバック
============================================ */

/**
 * ローカルストレージからデータを読み込み
 * @param {string} key - ストレージキー
 * @returns {array} データ配列
 */
function loadFromStorage(key) {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        debugLog('Storage load error:', error);
        return [];
    }
}

/**
 * ローカルストレージにデータを保存
 * @param {string} key - ストレージキー
 * @param {array} data - 保存するデータ
 */
function saveToStorage(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
    } catch (error) {
        debugLog('Storage save error:', error);
        showToast('データの保存に失敗しました');
    }
}

/* ============================================
   ポータル画面
============================================ */

/**
 * ピン留めされたメモを読み込んで表示
 */
async function loadPinnedMemos() {
    // APIまたはローカルストレージからメモを取得
    let memos = await fetchMemos();
    const pinnedMemos = memos.filter(m => m.pinned && !m.deleted);

    renderPinnedMemos(pinnedMemos);
}

/**
 * ピン留めメモを描画
 * @param {array} pinnedMemos - ピン留めされたメモ配列
 */
function renderPinnedMemos(pinnedMemos) {
    if (pinnedMemos.length === 0) {
        elements.pinnedList.innerHTML = '<p class="empty-message">ピン留めされたメモはありません</p>';
        return;
    }

    elements.pinnedList.innerHTML = pinnedMemos.map(memo => `
        <div class="pinned-item" data-id="${memo.id}">
            ${escapeHtml(memo.content)}
        </div>
    `).join('');
}

/* ============================================
   共有メモアプリ
============================================ */

/**
 * メモデータを取得
 * @returns {Promise<array>} メモ配列
 */
async function fetchMemos() {
    // API経由で取得を試みる
    const apiData = await apiRequest('getMemos');
    if (apiData && apiData.success) {
        state.memos = apiData.data;
        saveToStorage(CONFIG.STORAGE_KEYS.MEMOS, state.memos);
        return state.memos;
    }

    // フォールバック：ローカルストレージから取得
    state.memos = loadFromStorage(CONFIG.STORAGE_KEYS.MEMOS);
    return state.memos;
}

/**
 * メモを読み込んで表示
 */
async function loadMemos() {
    showLoading(true);
    await fetchMemos();
    renderMemos();
    showLoading(false);
}

/**
 * メモ一覧を描画
 */
function renderMemos() {
    // 削除されていないメモを時系列順（新しい順）で表示
    const visibleMemos = state.memos
        .filter(m => !m.deleted)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (visibleMemos.length === 0) {
        elements.memoList.innerHTML = '<p class="empty-message">メモはありません</p>';
        return;
    }

    elements.memoList.innerHTML = visibleMemos.map(memo => `
        <div class="memo-item ${memo.pinned ? 'pinned' : ''}" data-id="${memo.id}">
            <div class="memo-content">${escapeHtml(memo.content)}</div>
            <div class="memo-meta">
                <span>${formatDate(memo.createdAt)}</span>
                <div class="memo-actions">
                    <button class="action-btn pin-btn ${memo.pinned ? 'active' : ''}"
                            onclick="toggleMemoPin('${memo.id}')">
                        ${memo.pinned ? '📌' : 'ピン留め'}
                    </button>
                    <button class="action-btn delete-btn"
                            onclick="deleteMemo('${memo.id}')">
                        削除
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

/**
 * メモを追加
 */
async function addMemo() {
    const content = elements.memoInput.value.trim();
    if (!content) {
        showToast('メモを入力してください');
        return;
    }

    const newMemo = {
        id: generateId(),
        content: content,
        pinned: elements.memoPinCheck.checked,
        deleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    // ローカルに追加
    state.memos.unshift(newMemo);
    saveToStorage(CONFIG.STORAGE_KEYS.MEMOS, state.memos);

    // API経由で保存
    await apiRequest('addMemo', newMemo);

    // 入力欄をクリア
    elements.memoInput.value = '';
    elements.memoPinCheck.checked = false;

    // 再描画
    renderMemos();
    showToast('メモを追加しました');
}

/**
 * メモのピン留めを切り替え
 * @param {string} id - メモID
 */
async function toggleMemoPin(id) {
    const memo = state.memos.find(m => m.id === id);
    if (memo) {
        memo.pinned = !memo.pinned;
        memo.updatedAt = new Date().toISOString();

        saveToStorage(CONFIG.STORAGE_KEYS.MEMOS, state.memos);
        await apiRequest('updateMemo', memo);

        renderMemos();
        showToast(memo.pinned ? 'ピン留めしました' : 'ピン留めを解除しました');
    }
}

/**
 * メモを削除（論理削除）
 * @param {string} id - メモID
 */
async function deleteMemo(id) {
    if (!confirm('このメモを削除しますか？')) return;

    const memo = state.memos.find(m => m.id === id);
    if (memo) {
        memo.deleted = true;
        memo.updatedAt = new Date().toISOString();

        saveToStorage(CONFIG.STORAGE_KEYS.MEMOS, state.memos);
        await apiRequest('updateMemo', memo);

        renderMemos();
        showToast('メモを削除しました');
    }
}

/* ============================================
   今年やりたいことリスト
============================================ */

/**
 * やりたいことデータを取得
 * @returns {Promise<array>} やりたいことリスト配列
 */
async function fetchWishes() {
    const apiData = await apiRequest('getWishes');
    if (apiData && apiData.success) {
        state.wishes = apiData.data;
        saveToStorage(CONFIG.STORAGE_KEYS.WISHES, state.wishes);
        return state.wishes;
    }

    state.wishes = loadFromStorage(CONFIG.STORAGE_KEYS.WISHES);
    return state.wishes;
}

/**
 * やりたいことを読み込んで表示
 */
async function loadWishes() {
    showLoading(true);
    await fetchWishes();
    updateYearDisplay();
    renderWishes();
    showLoading(false);
}

/**
 * 年表示を更新
 */
function updateYearDisplay() {
    elements.currentYear.textContent = state.currentYear;
}

/**
 * やりたいこと一覧を描画
 */
function renderWishes() {
    // 現在の年とフィルターに基づいてフィルタリング
    let filteredWishes = state.wishes
        .filter(w => w.year === state.currentYear && !w.deleted);

    if (state.wishFilter !== 'all') {
        filteredWishes = filteredWishes.filter(w => w.status === state.wishFilter);
    }

    // 作成日順（新しい順）でソート
    filteredWishes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (filteredWishes.length === 0) {
        elements.wishList.innerHTML = `<p class="empty-message">${state.currentYear}年のやりたいことはありません</p>`;
        return;
    }

    const statusLabels = {
        not_started: '未着手',
        in_progress: '進行中',
        completed: '完了'
    };

    elements.wishList.innerHTML = filteredWishes.map(wish => `
        <div class="wish-item" data-id="${wish.id}">
            <div class="wish-header">
                <span class="wish-title">${escapeHtml(wish.title)}</span>
                <span class="wish-status ${wish.status}">${statusLabels[wish.status]}</span>
            </div>
            ${wish.comment ? `<div class="wish-comment">${escapeHtml(wish.comment)}</div>` : ''}
            <div class="wish-actions">
                <select class="status-select" onchange="updateWishStatus('${wish.id}', this.value)">
                    <option value="not_started" ${wish.status === 'not_started' ? 'selected' : ''}>未着手</option>
                    <option value="in_progress" ${wish.status === 'in_progress' ? 'selected' : ''}>進行中</option>
                    <option value="completed" ${wish.status === 'completed' ? 'selected' : ''}>完了</option>
                </select>
                <div class="memo-actions">
                    <button class="action-btn" onclick="editWishComment('${wish.id}')">コメント</button>
                    <button class="action-btn delete-btn" onclick="deleteWish('${wish.id}')">削除</button>
                </div>
            </div>
        </div>
    `).join('');
}

/**
 * やりたいことを追加
 */
async function addWish() {
    const title = elements.wishInput.value.trim();
    if (!title) {
        showToast('やりたいことを入力してください');
        return;
    }

    const newWish = {
        id: generateId(),
        title: title,
        year: state.currentYear,
        status: 'not_started',
        comment: '',
        deleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    state.wishes.unshift(newWish);
    saveToStorage(CONFIG.STORAGE_KEYS.WISHES, state.wishes);
    await apiRequest('addWish', newWish);

    elements.wishInput.value = '';
    renderWishes();
    showToast('追加しました');
}

/**
 * やりたいことのステータスを更新
 * @param {string} id - ID
 * @param {string} status - 新しいステータス
 */
async function updateWishStatus(id, status) {
    const wish = state.wishes.find(w => w.id === id);
    if (wish) {
        wish.status = status;
        wish.updatedAt = new Date().toISOString();

        saveToStorage(CONFIG.STORAGE_KEYS.WISHES, state.wishes);
        await apiRequest('updateWish', wish);

        renderWishes();
    }
}

/**
 * やりたいことのコメントを編集
 * @param {string} id - ID
 */
async function editWishComment(id) {
    const wish = state.wishes.find(w => w.id === id);
    if (wish) {
        const comment = prompt('コメントを入力:', wish.comment || '');
        if (comment !== null) {
            wish.comment = comment;
            wish.updatedAt = new Date().toISOString();

            saveToStorage(CONFIG.STORAGE_KEYS.WISHES, state.wishes);
            await apiRequest('updateWish', wish);

            renderWishes();
        }
    }
}

/**
 * やりたいことを削除
 * @param {string} id - ID
 */
async function deleteWish(id) {
    if (!confirm('削除しますか？')) return;

    const wish = state.wishes.find(w => w.id === id);
    if (wish) {
        wish.deleted = true;
        wish.updatedAt = new Date().toISOString();

        saveToStorage(CONFIG.STORAGE_KEYS.WISHES, state.wishes);
        await apiRequest('updateWish', wish);

        renderWishes();
        showToast('削除しました');
    }
}

/* ============================================
   買い物リスト
============================================ */

/**
 * 買い物リストデータを取得
 * @returns {Promise<array>} 買い物リスト配列
 */
async function fetchShopping() {
    const apiData = await apiRequest('getShopping');
    if (apiData && apiData.success) {
        state.shopping = apiData.data;
        saveToStorage(CONFIG.STORAGE_KEYS.SHOPPING, state.shopping);
        return state.shopping;
    }

    state.shopping = loadFromStorage(CONFIG.STORAGE_KEYS.SHOPPING);
    return state.shopping;
}

/**
 * 買い物リストを読み込んで表示
 */
async function loadShopping() {
    showLoading(true);
    await fetchShopping();
    renderShopping();
    showLoading(false);
}

/**
 * 買い物リストを描画
 */
function renderShopping() {
    // フィルターに基づいて表示
    let filteredItems = state.shopping.filter(item => !item.deleted);

    if (state.shoppingFilter === 'active') {
        filteredItems = filteredItems.filter(item => !item.completed);
    } else {
        filteredItems = filteredItems.filter(item => item.completed);
    }

    // 作成日順
    filteredItems.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (filteredItems.length === 0) {
        const message = state.shoppingFilter === 'active'
            ? '買い物リストは空です'
            : '購入済みアイテムはありません';
        elements.shoppingList.innerHTML = `<p class="empty-message">${message}</p>`;
        return;
    }

    elements.shoppingList.innerHTML = filteredItems.map(item => `
        <div class="shopping-item ${item.completed ? 'completed' : ''}" data-id="${item.id}">
            <div class="shopping-checkbox ${item.completed ? 'checked' : ''}"
                 onclick="toggleShoppingItem('${item.id}')"></div>
            <span class="shopping-name">${escapeHtml(item.name)}</span>
            <button class="action-btn delete-btn" onclick="deleteShoppingItem('${item.id}')">×</button>
        </div>
    `).join('');
}

/**
 * 買い物アイテムを追加
 */
async function addShoppingItem() {
    const name = elements.shoppingInput.value.trim();
    if (!name) {
        showToast('アイテム名を入力してください');
        return;
    }

    const newItem = {
        id: generateId(),
        name: name,
        completed: false,
        deleted: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };

    state.shopping.unshift(newItem);
    saveToStorage(CONFIG.STORAGE_KEYS.SHOPPING, state.shopping);
    await apiRequest('addShopping', newItem);

    elements.shoppingInput.value = '';
    renderShopping();
    showToast('追加しました');
}

/**
 * 買い物アイテムのチェックを切り替え
 * @param {string} id - アイテムID
 */
async function toggleShoppingItem(id) {
    const item = state.shopping.find(i => i.id === id);
    if (item) {
        item.completed = !item.completed;
        item.updatedAt = new Date().toISOString();

        saveToStorage(CONFIG.STORAGE_KEYS.SHOPPING, state.shopping);
        await apiRequest('updateShopping', item);

        renderShopping();
    }
}

/**
 * 買い物アイテムを削除
 * @param {string} id - アイテムID
 */
async function deleteShoppingItem(id) {
    const item = state.shopping.find(i => i.id === id);
    if (item) {
        item.deleted = true;
        item.updatedAt = new Date().toISOString();

        saveToStorage(CONFIG.STORAGE_KEYS.SHOPPING, state.shopping);
        await apiRequest('updateShopping', item);

        renderShopping();
        showToast('削除しました');
    }
}

/* ============================================
   設定画面
============================================ */

/**
 * 設定を読み込み
 */
function loadSettings() {
    elements.apiUrl.value = CONFIG.API_URL || '';
}

/**
 * 設定を保存
 */
function saveSettings() {
    const url = elements.apiUrl.value.trim();
    saveApiUrl(url);
    showToast('設定を保存しました');
}

/**
 * キャッシュをクリア
 */
function clearCache() {
    if (!confirm('キャッシュをクリアしますか？')) return;

    localStorage.removeItem(CONFIG.STORAGE_KEYS.MEMOS);
    localStorage.removeItem(CONFIG.STORAGE_KEYS.WISHES);
    localStorage.removeItem(CONFIG.STORAGE_KEYS.SHOPPING);
    localStorage.removeItem(CONFIG.STORAGE_KEYS.LAST_SYNC);

    state.memos = [];
    state.wishes = [];
    state.shopping = [];

    showToast('キャッシュをクリアしました');
}

/* ============================================
   ヘルパー関数
============================================ */

/**
 * HTMLエスケープ
 * @param {string} text - エスケープするテキスト
 * @returns {string} エスケープされたテキスト
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/* ============================================
   イベントリスナーの設定
============================================ */
function setupEventListeners() {
    // アプリカードのクリック
    document.querySelectorAll('.app-card').forEach(card => {
        card.addEventListener('click', () => {
            const page = card.dataset.page;
            if (page) navigateTo(page);
        });
    });

    // 戻るボタン
    elements.backBtn.addEventListener('click', () => {
        navigateTo('portal');
    });

    // 更新ボタン
    elements.refreshBtn.addEventListener('click', () => {
        loadPageData(state.currentPage);
        showToast('更新しました');
    });

    // メモ追加
    elements.memoAddBtn.addEventListener('click', addMemo);
    elements.memoInput.addEventListener('keydown', (e) => {
        // Ctrl+Enter または Cmd+Enter で送信
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            addMemo();
        }
    });

    // やりたいこと：年変更
    elements.prevYear.addEventListener('click', () => {
        state.currentYear--;
        updateYearDisplay();
        renderWishes();
    });
    elements.nextYear.addEventListener('click', () => {
        state.currentYear++;
        updateYearDisplay();
        renderWishes();
    });

    // やりたいこと：追加
    elements.wishAddBtn.addEventListener('click', addWish);
    elements.wishInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') addWish();
    });

    // やりたいこと：フィルター
    document.querySelectorAll('#page-wishlist .filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('#page-wishlist .filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            state.wishFilter = tab.dataset.filter;
            renderWishes();
        });
    });

    // 買い物：追加
    elements.shoppingAddBtn.addEventListener('click', addShoppingItem);
    elements.shoppingInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') addShoppingItem();
    });

    // 買い物：フィルター
    document.querySelectorAll('#page-shopping .filter-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('#page-shopping .filter-tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            state.shoppingFilter = tab.dataset.filter;
            renderShopping();
        });
    });

    // 設定：保存
    elements.saveSettings.addEventListener('click', saveSettings);

    // 設定：キャッシュクリア
    elements.clearCache.addEventListener('click', clearCache);

    // スワイプで戻る（iOS風のジェスチャー）
    // 拡張案：実装する場合はここに追加
}

/* ============================================
   アプリ初期化
============================================ */
function initApp() {
    debugLog('App initializing...');

    // イベントリスナーを設定
    setupEventListeners();

    // 初期データを読み込み
    loadPinnedMemos();

    // 年表示を初期化
    updateYearDisplay();

    debugLog('App initialized');
}

// DOMContentLoaded で初期化
document.addEventListener('DOMContentLoaded', initApp);

// Service Workerの登録（オフライン対応用・拡張案）
// if ('serviceWorker' in navigator) {
//     navigator.serviceWorker.register('/sw.js')
//         .then(reg => debugLog('Service Worker registered'))
//         .catch(err => debugLog('Service Worker registration failed:', err));
// }
