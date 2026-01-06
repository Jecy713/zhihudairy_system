<template>
    <div class="personal-box">
        <van-nav-bar title="个人中心" left-arrow @click-left="$router.go(-1)" />
        
        <!-- 用户信息区域 -->
        <div class="user-info">
            <div class="avatar-wrapper">
                <van-image
                    :src="avatarUrl"
                    fit="cover"
                    round
                    class="avatar"
                />
            </div>
            <div class="phone-info">
                <p class="phone-label">手机号</p>
                <p class="phone-number">{{ userPhone || '未登录' }}</p>
            </div>
        </div>

        <!-- 功能按钮区域 -->
        <div class="action-buttons">
            <van-cell-group inset>
                <van-cell
                    title="我的收藏"
                    is-link
                    :value="`${favoriteCount}条`"
                    @click="openFavorites"
                >
                    <template #icon>
                        <van-icon name="star-o" size="20px" style="margin-right: 8px;" />
                    </template>
                </van-cell>
            </van-cell-group>
        </div>

        <!-- 退出登录按钮 -->
        <div class="logout-section">
            <van-button
                round
                block
                type="danger"
                @click="handleLogout"
                :disabled="!isLoggedIn"
            >
                退出登录
            </van-button>
        </div>

        <!-- 收藏列表弹窗 -->
        <van-popup
            v-model:show="showFavorites"
            position="bottom"
            :style="{ height: '80%' }"
            round
            closeable
            close-icon-position="top-right"
        >
            <div class="favorites-popup">
                <div class="popup-header">
                    <h3>我的收藏</h3>
                    <p class="favorite-count">共{{ favoriteCount }}条</p>
                </div>
                <div class="favorites-list" v-if="favoriteList.length > 0">
                    <van-list
                        v-model:loading="loading"
                        :finished="finished"
                        finished-text="没有更多了"
                        @load="loadFavorites"
                    >
                        <div
                            v-for="item in favoriteList"
                            :key="item.id"
                            class="favorite-item"
                        >
                            <router-link :to="`/detail/${item.id}`" @click="showFavorites = false">
                                <div class="favorite-content">
                                    <div class="favorite-text">
                                        <p class="favorite-title">{{ item.title }}</p>
                                        <p class="favorite-hint" v-if="item.hint">{{ item.hint }}</p>
                                    </div>
                                    <van-image
                                        v-if="item.image"
                                        :src="item.image"
                                        fit="cover"
                                        class="favorite-image"
                                    />
                                </div>
                            </router-link>
                        </div>
                    </van-list>
                </div>
                <van-empty
                    v-else
                    description="暂无收藏"
                    image="search"
                />
            </div>
        </van-popup>
    </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, onActivated, watch } from 'vue'
import { useRouter } from 'vue-router'
import { showToast, showConfirmDialog } from 'vant'
import { getFavorites, isLoggedIn } from '@/utils/favorite'
import http from '@/request/index'
import timg from '@/assets/images/timg.jpg'

const router = useRouter()

// 用户信息
const avatarUrl = ref(timg)
const userPhone = ref('')

// 收藏相关
const showFavorites = ref(false)
const favoriteList = ref([])
const loading = ref(false)
const finished = ref(false)
const favoriteIds = ref([])

// 计算收藏数量
const favoriteCount = computed(() => favoriteIds.value.length)

// 获取用户信息
const getUserInfo = () => {
    const savedAvatar = localStorage.getItem('userAvatar')
    const savedPhone = localStorage.getItem('userPhone')
    
    if (savedAvatar) {
        avatarUrl.value = savedAvatar
    } else {
        avatarUrl.value = timg
    }
    
    userPhone.value = savedPhone || ''
}

// 加载收藏ID列表（用于显示收藏数量）
const loadFavoriteIds = () => {
    favoriteIds.value = getFavorites()
}

// 加载收藏列表详情
const loadFavorites = async () => {
    if (loading.value || finished.value) return
    
    loading.value = true
    
    try {
        // 重新获取收藏的ID列表（确保数据最新）
        favoriteIds.value = getFavorites()
        
        if (favoriteIds.value.length === 0) {
            finished.value = true
            loading.value = false
            return
        }
        
        // 根据ID获取新闻详情
        const promises = favoriteIds.value.map(id => 
            http.get(`/api/news/${id}`).catch(err => {
                console.error(`获取新闻 ${id} 失败:`, err)
                return null
            })
        )
        
        const results = await Promise.all(promises)
        
        // 过滤掉失败的请求
        favoriteList.value = results.filter(item => item !== null)
        
        finished.value = true
    } catch (error) {
        console.error('加载收藏列表失败:', error)
        showToast('加载收藏列表失败')
    } finally {
        loading.value = false
    }
}

// 打开收藏弹窗时加载数据
const openFavorites = () => {
    showFavorites.value = true
    // 每次打开都重新加载，确保数据最新
    favoriteList.value = []
    finished.value = false
    loadFavorites()
}

// 退出登录
const handleLogout = async () => {
    if (!isLoggedIn()) {
        showToast('您还未登录')
        return
    }
    
    try {
        await showConfirmDialog({
            title: '提示',
            message: '确定要退出登录吗？'
        })
        
        // 清除登录状态和头像，但保留用户数据（手机号、收藏）
        localStorage.removeItem('isLoggedIn')
        localStorage.removeItem('userAvatar')
        // 触发头像更新事件
        window.dispatchEvent(new Event('avatarUpdated'))
        // 触发登录状态变化事件
        window.dispatchEvent(new Event('loginStatusChanged'))
        
        showToast('已退出登录')
        
        // 跳转到首页
        setTimeout(() => {
            router.push('/')
        }, 500)
    } catch {
        // 用户取消
    }
}

const handleStorageChange = (e) => {
    if (e.key === 'userAvatar' || e.key === 'userPhone') {
        getUserInfo()
        // 当手机号变化时（切换账号），重新加载收藏数量
        if (e.key === 'userPhone') {
            loadFavoriteIds()
        }
    }
}

// 监听收藏变化的自定义事件（同一标签页内）
const handleFavoriteChange = () => {
    loadFavoriteIds()
}

onMounted(() => {
    getUserInfo()
    // 立即加载收藏数量
    loadFavoriteIds()
    // 监听头像更新
    window.addEventListener('avatarUpdated', getUserInfo)
    // 监听收藏变化（同一标签页内）
    window.addEventListener('favoriteChanged', handleFavoriteChange)
    window.addEventListener('storage', handleStorageChange)
})

onActivated(() => {
    // 如果使用了keep-alive，页面激活时刷新收藏数量
    loadFavoriteIds()
})

onUnmounted(() => {
    window.removeEventListener('avatarUpdated', getUserInfo)
    window.removeEventListener('favoriteChanged', handleFavoriteChange)
    window.removeEventListener('storage', handleStorageChange)
})
</script>

<style lang="scss" scoped>
.personal-box {
    min-height: 100vh;
    background-color: #f7f8fa;
    padding-bottom: 20px;

    // 用户信息区域
    .user-info {
        padding: 40px 30px;
        display: flex;
        align-items: center;
        gap: 30px;

        .avatar-wrapper {
            .avatar {
                width: 120px;
                height: 120px;
                border: 4px solid rgba(255, 255, 255, 0.3);
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            }
        }

        .phone-info {
            flex: 1;
            color: black;

            .phone-label {
                font-size: 24px;
                opacity: 0.8;
                margin-bottom: 10px;
            }

            .phone-number {
                font-size: 36px;
                font-weight: 500;
            }
        }
    }

    // 功能按钮区域
    .action-buttons {
        margin-top: 30px;
        padding: 0 20px;
    }

    // 退出登录区域
    .logout-section {
        margin-top: 40px;
        padding: 0 20px;
    }

    // 收藏弹窗
    .favorites-popup {
        height: 100%;
        display: flex;
        flex-direction: column;
        background-color: #fff;

        .popup-header {
            padding: 30px 30px 20px;
            border-bottom: 1px solid #ebedf0;
            text-align: center;

            h3 {
                font-size: 36px;
                font-weight: 600;
                margin: 0 0 10px 0;
                color: #323233;
            }

            .favorite-count {
                font-size: 24px;
                color: #969799;
                margin: 0;
            }
        }

        .favorites-list {
            flex: 1;
            overflow-y: auto;
            padding: 20px 0;

            .favorite-item {
                padding: 0 30px;
                margin-bottom: 20px;

                a {
                    display: block;
                    text-decoration: none;
                }

                .favorite-content {
                    display: flex;
                    flex-direction: row;
                    justify-content: space-between;
                    align-items: center;
                    gap: 20px;
                    padding: 20px;
                    background-color: #f7f8fa;
                    border-radius: 12px;
                    transition: all 0.3s;

                    &:active {
                        background-color: #ebedf0;
                        transform: scale(0.98);
                    }

                    .favorite-text {
                        flex: 1;
                        min-width: 0;
                        display: flex;
                        flex-direction: column;
                        justify-content: center;

                        .favorite-title {
                            font-size: 32px;
                            color: #323233;
                            line-height: 1.5;
                            margin: 0 0 10px 0;
                            overflow: hidden;
                            text-overflow: ellipsis;
                            display: -webkit-box;
                            -webkit-line-clamp: 3;
                            line-clamp: 3;
                            -webkit-box-orient: vertical;
                        }

                        .favorite-hint {
                            font-size: 24px;
                            color: #969799;
                            margin: 0;
                        }
                    }

                    .favorite-image {
                        width: 160px;
                        height: 120px;
                        border-radius: 8px;
                        flex-shrink: 0;
                        object-fit: cover;
                    }
                }
            }
        }
    }
}

// 移动端适配
@media screen and (max-width: 768px) {
    .personal-box {
        .user-info {
            padding: 30px 20px;
            gap: 20px;

            .avatar-wrapper .avatar {
                width: 100px;
                height: 100px;
            }

            .phone-info {
                .phone-label {
                    font-size: 22px;
                }

                .phone-number {
                    font-size: 32px;
                }
            }
        }

        .favorites-popup {
            .favorite-item {
                padding: 0 20px;

                .favorite-content {
                    padding: 15px;
                    flex-direction: row;

                    .favorite-text .favorite-title {
                        font-size: 28px;
                    }

                    .favorite-image {
                        width: 140px;
                        height: 100px;
                    }
                }
            }
        }
    }
}

// 小屏幕适配
@media screen and (max-width: 480px) {
    .personal-box {
        .user-info {
            padding: 25px 15px;
            gap: 15px;

            .avatar-wrapper .avatar {
                width: 80px;
                height: 80px;
            }

            .phone-info {
                .phone-label {
                    font-size: 20px;
                }

                .phone-number {
                    font-size: 28px;
                }
            }
        }

        .favorites-popup {
            .popup-header h3 {
                font-size: 32px;
            }

            .favorite-item {
                padding: 0 15px;
                margin-bottom: 15px;

                .favorite-content {
                    padding: 12px;
                    flex-direction: row;
                    align-items: center;

                    .favorite-text {
                        flex: 1;
                    }

                    .favorite-image {
                        width: 120px;
                        height: 90px;
                        flex-shrink: 0;
                    }
                }
            }
        }
    }
}
</style>
