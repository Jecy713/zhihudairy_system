<template>
    <header class="home-head-box">
        <div class="info">
            <div class="time">
                <span>{{ time.day }}</span>
                <span>{{ time.month }}</span>
            </div>
            <h2 class="title">仿知乎日报</h2>
        </div>

        <div class="picture">
            <router-link :to="loginStatus ? '/personal' : '/login'">
                <img :src="avatarUrl" alt="" />
            </router-link>
        </div>
    </header>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted, onActivated, watch } from 'vue'
import { useRoute } from 'vue-router'
import { isLoggedIn } from '@/utils/favorite'
import timg from '@/assets/images/timg.jpg';

const props = defineProps({ today: String })
const route = useRoute()

const avatarUrl = ref(timg)
const loginStatus = ref(isLoggedIn())

// 获取用户头像
const getUserAvatar = () => {
    // 检查登录状态
    loginStatus.value = isLoggedIn()
    
    // 如果未登录，显示默认头像
    if (!loginStatus.value) {
        avatarUrl.value = timg
        return
    }
    
    // 已登录，获取保存的头像
    const savedAvatar = localStorage.getItem('userAvatar')
    if (savedAvatar) {
        avatarUrl.value = savedAvatar
    } else {
        avatarUrl.value = timg
    }
}

// 监听localStorage变化（用于头像更新）
const handleStorageChange = (e) => {
    if (e.key === 'userAvatar' || e.key === 'isLoggedIn') {
        getUserAvatar()
    }
}

// 监听登录状态变化
const handleLoginStatusChange = () => {
    getUserAvatar()
}

const time = computed(() => {
    let [, month, day] = props.today.match(/^\d{4}(\d{2})(\d{2})$/),
        area = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
    return {
        month: area[month] + '月',
        day
    };
})

// 监听路由变化，确保从登录页返回时刷新头像
watch(() => route.path, (newPath) => {
    if (newPath === '/') {
        getUserAvatar()
    }
}, { immediate: false })

onMounted(() => {
    getUserAvatar()
    // 监听storage事件（跨标签页同步）
    window.addEventListener('storage', handleStorageChange)
    // 监听自定义事件（同一标签页内更新）
    window.addEventListener('avatarUpdated', getUserAvatar)
    window.addEventListener('loginStatusChanged', handleLoginStatusChange)
})

onActivated(() => {
    // 如果使用了keep-alive，页面激活时刷新头像
    getUserAvatar()
})

onUnmounted(() => {
    window.removeEventListener('storage', handleStorageChange)
    window.removeEventListener('avatarUpdated', getUserAvatar)
    window.removeEventListener('loginStatusChanged', handleLoginStatusChange)
})

// 暴露方法供外部调用（当在同一标签页更新头像时）
defineExpose({
    refreshAvatar: getUserAvatar
})
</script>

<style lang="scss" scoped>
.home-head-box {
    box-sizing: border-box;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 20px 30px;

    .picture {
        width: 64px;
        height: 64px;
        border-radius: 50%;
        overflow: hidden;

        img {
            display: block;
            width: 100%;
            height: 100%;
        }
    }

    .info {
        display: flex;
        align-items: center;

        .title {
            padding-left: 24px;
            height: 64px;
            line-height: 64px;
            font-size: 40px;
            border-left: 2px solid #EEE;
        }

        .time {
            padding-right: 30px;
            height: 70px;

            span {
                display: block;
                text-align: center;
                line-height: 35px;
                font-size: 24px;

                &:nth-child(1) {
                    font-size: 32px;
                }
            }
        }
    }
}
</style>