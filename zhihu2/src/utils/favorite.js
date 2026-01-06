// 收藏功能工具函数

const FAVORITE_KEY_PREFIX = 'zhihu_favorites_'

/**
 * 获取当前登录用户的手机号
 * @returns {string|null}
 */
function getCurrentUserPhone() {
    return localStorage.getItem('userPhone')
}

/**
 * 获取当前用户的收藏键名
 * @returns {string}
 */
function getFavoriteKey() {
    const phone = getCurrentUserPhone()
    return phone ? `${FAVORITE_KEY_PREFIX}${phone}` : null
}

/**
 * 获取所有收藏的新闻ID列表
 */
export function getFavorites() {
    try {
        const key = getFavoriteKey()
        if (!key) {
            return []
        }
        const favorites = localStorage.getItem(key)
        return favorites ? JSON.parse(favorites) : []
    } catch (error) {
        console.error('获取收藏列表失败:', error)
        return []
    }
}

/**
 * 检查新闻是否已收藏
 * @param {string|number} newsId - 新闻ID
 * @returns {boolean}
 */
export function isFavorited(newsId) {
    const favorites = getFavorites()
    return favorites.includes(String(newsId))
}

/**
 * 添加收藏
 * @param {string|number} newsId - 新闻ID
 */
export function addFavorite(newsId) {
    try {
        const key = getFavoriteKey()
        if (!key) {
            console.warn('未登录，无法添加收藏')
            return
        }
        const favorites = getFavorites()
        const idStr = String(newsId)
        if (!favorites.includes(idStr)) {
            favorites.push(idStr)
            localStorage.setItem(key, JSON.stringify(favorites))
            // 触发自定义事件，通知其他组件收藏已更新
            window.dispatchEvent(new Event('favoriteChanged'))
        }
    } catch (error) {
        console.error('添加收藏失败:', error)
    }
}

/**
 * 取消收藏
 * @param {string|number} newsId - 新闻ID
 */
export function removeFavorite(newsId) {
    try {
        const key = getFavoriteKey()
        if (!key) {
            console.warn('未登录，无法取消收藏')
            return
        }
        const favorites = getFavorites()
        const idStr = String(newsId)
        const index = favorites.indexOf(idStr)
        if (index > -1) {
            favorites.splice(index, 1)
            localStorage.setItem(key, JSON.stringify(favorites))
            // 触发自定义事件，通知其他组件收藏已更新
            window.dispatchEvent(new Event('favoriteChanged'))
        }
    } catch (error) {
        console.error('取消收藏失败:', error)
    }
}

/**
 * 切换收藏状态
 * @param {string|number} newsId - 新闻ID
 * @returns {boolean} 返回新的收藏状态（true=已收藏，false=未收藏）
 */
export function toggleFavorite(newsId) {
    if (isFavorited(newsId)) {
        removeFavorite(newsId)
        return false
    } else {
        addFavorite(newsId)
        return true
    }
}

/**
 * 检查用户是否已登录
 * @returns {boolean}
 */
export function isLoggedIn() {
    return localStorage.getItem('isLoggedIn') === 'true'
}

/**
 * 迁移旧版本的全局收藏到当前账号（如果需要）
 * 注意：根据需求，切换账号时应该清除旧收藏，使用新账号的收藏
 * 此函数仅用于处理可能存在的旧数据，不会自动调用
 */
export function migrateOldFavorites() {
    try {
        const oldKey = 'zhihu_favorites'
        const oldFavorites = localStorage.getItem(oldKey)
        if (oldFavorites) {
            // 如果存在旧收藏，可以选择迁移或清除
            // 根据需求，这里选择清除旧收藏
            localStorage.removeItem(oldKey)
        }
    } catch (error) {
        console.error('迁移旧收藏失败:', error)
    }
}

