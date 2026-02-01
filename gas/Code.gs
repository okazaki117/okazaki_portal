/**
 * ============================================
 * 家族ポータル - Google Apps Script API
 *
 * このスクリプトをGoogle Apps Scriptに貼り付けて、
 * Webアプリとしてデプロイしてください。
 *
 * デプロイ手順：
 * 1. Google スプレッドシートを新規作成
 * 2. 拡張機能 > Apps Script を開く
 * 3. このコードを貼り付け
 * 4. setupSheets() を実行してシートを初期化
 * 5. デプロイ > 新しいデプロイ
 * 6. 種類: ウェブアプリ
 * 7. アクセス: 全員（匿名ユーザーを含む）※またはGoogleアカウント限定
 * 8. デプロイしてURLを取得
 * ============================================
 */

// スプレッドシートのID（デプロイ後に自動設定される）
// 手動で設定する場合はここにIDを入力
const SPREADSHEET_ID = '';

/**
 * スプレッドシートを取得
 * @returns {GoogleAppsScript.Spreadsheet.Spreadsheet}
 */
function getSpreadsheet() {
  if (SPREADSHEET_ID) {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  // アクティブなスプレッドシートを使用
  return SpreadsheetApp.getActiveSpreadsheet();
}

/**
 * 初期セットアップ：シートを作成
 * ※ 最初に1回だけ実行してください
 */
function setupSheets() {
  const ss = getSpreadsheet();

  // メモシート
  let memoSheet = ss.getSheetByName('Memos');
  if (!memoSheet) {
    memoSheet = ss.insertSheet('Memos');
    memoSheet.appendRow(['id', 'content', 'pinned', 'deleted', 'createdAt', 'updatedAt']);
    memoSheet.getRange(1, 1, 1, 6).setFontWeight('bold');
  }

  // やりたいことシート
  let wishSheet = ss.getSheetByName('Wishes');
  if (!wishSheet) {
    wishSheet = ss.insertSheet('Wishes');
    wishSheet.appendRow(['id', 'title', 'year', 'status', 'comment', 'deleted', 'createdAt', 'updatedAt']);
    wishSheet.getRange(1, 1, 1, 8).setFontWeight('bold');
  }

  // 買い物リストシート
  let shoppingSheet = ss.getSheetByName('Shopping');
  if (!shoppingSheet) {
    shoppingSheet = ss.insertSheet('Shopping');
    shoppingSheet.appendRow(['id', 'name', 'completed', 'deleted', 'createdAt', 'updatedAt']);
    shoppingSheet.getRange(1, 1, 1, 6).setFontWeight('bold');
  }

  Logger.log('シートのセットアップが完了しました');
}

/**
 * GETリクエストを処理
 * @param {object} e - イベントオブジェクト
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function doGet(e) {
  return handleRequest(e);
}

/**
 * POSTリクエストを処理
 * @param {object} e - イベントオブジェクト
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function doPost(e) {
  return handleRequest(e);
}

/**
 * リクエストを処理
 * @param {object} e - イベントオブジェクト
 * @returns {GoogleAppsScript.Content.TextOutput}
 */
function handleRequest(e) {
  // CORS対応のヘッダー
  const output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);

  try {
    const action = e.parameter.action;
    let data = {};

    // POSTデータを解析
    if (e.postData && e.postData.contents) {
      data = JSON.parse(e.postData.contents);
    }

    let result;

    switch (action) {
      // === メモ関連 ===
      case 'getMemos':
        result = getMemos();
        break;
      case 'addMemo':
        result = addMemo(data);
        break;
      case 'updateMemo':
        result = updateMemo(data);
        break;

      // === やりたいこと関連 ===
      case 'getWishes':
        result = getWishes();
        break;
      case 'addWish':
        result = addWish(data);
        break;
      case 'updateWish':
        result = updateWish(data);
        break;

      // === 買い物リスト関連 ===
      case 'getShopping':
        result = getShopping();
        break;
      case 'addShopping':
        result = addShopping(data);
        break;
      case 'updateShopping':
        result = updateShopping(data);
        break;

      default:
        result = { success: false, error: 'Unknown action: ' + action };
    }

    output.setContent(JSON.stringify(result));

  } catch (error) {
    output.setContent(JSON.stringify({
      success: false,
      error: error.toString()
    }));
  }

  return output;
}

/* ============================================
   メモ関連の関数
============================================ */

/**
 * 全メモを取得
 * @returns {object} レスポンスオブジェクト
 */
function getMemos() {
  const sheet = getSpreadsheet().getSheetByName('Memos');
  const data = sheet.getDataRange().getValues();
  const headers = data[0];

  const memos = data.slice(1).map(row => {
    const memo = {};
    headers.forEach((header, index) => {
      memo[header] = row[index];
    });
    return memo;
  });

  return { success: true, data: memos };
}

/**
 * メモを追加
 * @param {object} memo - メモデータ
 * @returns {object} レスポンスオブジェクト
 */
function addMemo(memo) {
  const sheet = getSpreadsheet().getSheetByName('Memos');
  sheet.appendRow([
    memo.id,
    memo.content,
    memo.pinned,
    memo.deleted,
    memo.createdAt,
    memo.updatedAt
  ]);
  return { success: true, id: memo.id };
}

/**
 * メモを更新
 * @param {object} memo - メモデータ
 * @returns {object} レスポンスオブジェクト
 */
function updateMemo(memo) {
  const sheet = getSpreadsheet().getSheetByName('Memos');
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === memo.id) {
      sheet.getRange(i + 1, 1, 1, 6).setValues([[
        memo.id,
        memo.content,
        memo.pinned,
        memo.deleted,
        memo.createdAt,
        memo.updatedAt
      ]]);
      return { success: true };
    }
  }

  return { success: false, error: 'Memo not found' };
}

/* ============================================
   やりたいこと関連の関数
============================================ */

/**
 * 全やりたいことを取得
 * @returns {object} レスポンスオブジェクト
 */
function getWishes() {
  const sheet = getSpreadsheet().getSheetByName('Wishes');
  const data = sheet.getDataRange().getValues();
  const headers = data[0];

  const wishes = data.slice(1).map(row => {
    const wish = {};
    headers.forEach((header, index) => {
      wish[header] = row[index];
    });
    return wish;
  });

  return { success: true, data: wishes };
}

/**
 * やりたいことを追加
 * @param {object} wish - やりたいことデータ
 * @returns {object} レスポンスオブジェクト
 */
function addWish(wish) {
  const sheet = getSpreadsheet().getSheetByName('Wishes');
  sheet.appendRow([
    wish.id,
    wish.title,
    wish.year,
    wish.status,
    wish.comment,
    wish.deleted,
    wish.createdAt,
    wish.updatedAt
  ]);
  return { success: true, id: wish.id };
}

/**
 * やりたいことを更新
 * @param {object} wish - やりたいことデータ
 * @returns {object} レスポンスオブジェクト
 */
function updateWish(wish) {
  const sheet = getSpreadsheet().getSheetByName('Wishes');
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === wish.id) {
      sheet.getRange(i + 1, 1, 1, 8).setValues([[
        wish.id,
        wish.title,
        wish.year,
        wish.status,
        wish.comment,
        wish.deleted,
        wish.createdAt,
        wish.updatedAt
      ]]);
      return { success: true };
    }
  }

  return { success: false, error: 'Wish not found' };
}

/* ============================================
   買い物リスト関連の関数
============================================ */

/**
 * 全買い物アイテムを取得
 * @returns {object} レスポンスオブジェクト
 */
function getShopping() {
  const sheet = getSpreadsheet().getSheetByName('Shopping');
  const data = sheet.getDataRange().getValues();
  const headers = data[0];

  const items = data.slice(1).map(row => {
    const item = {};
    headers.forEach((header, index) => {
      item[header] = row[index];
    });
    return item;
  });

  return { success: true, data: items };
}

/**
 * 買い物アイテムを追加
 * @param {object} item - アイテムデータ
 * @returns {object} レスポンスオブジェクト
 */
function addShopping(item) {
  const sheet = getSpreadsheet().getSheetByName('Shopping');
  sheet.appendRow([
    item.id,
    item.name,
    item.completed,
    item.deleted,
    item.createdAt,
    item.updatedAt
  ]);
  return { success: true, id: item.id };
}

/**
 * 買い物アイテムを更新
 * @param {object} item - アイテムデータ
 * @returns {object} レスポンスオブジェクト
 */
function updateShopping(item) {
  const sheet = getSpreadsheet().getSheetByName('Shopping');
  const data = sheet.getDataRange().getValues();

  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === item.id) {
      sheet.getRange(i + 1, 1, 1, 6).setValues([[
        item.id,
        item.name,
        item.completed,
        item.deleted,
        item.createdAt,
        item.updatedAt
      ]]);
      return { success: true };
    }
  }

  return { success: false, error: 'Item not found' };
}

/* ============================================
   ユーティリティ関数
============================================ */

/**
 * テスト用：スプレッドシートの内容を確認
 */
function testGetAllData() {
  Logger.log('Memos: ' + JSON.stringify(getMemos()));
  Logger.log('Wishes: ' + JSON.stringify(getWishes()));
  Logger.log('Shopping: ' + JSON.stringify(getShopping()));
}

/**
 * 拡張案：認証トークンの検証
 * シンプルなトークンベース認証を追加する場合
 */
// const AUTH_TOKEN = 'your-secret-token-here';
//
// function validateToken(token) {
//   return token === AUTH_TOKEN;
// }
