<template>
    <div class="detail-box">
       <!-- 新闻内容  -->
        <div class="news-body" v-html="news.body"></div>
        <!-- 底部图标 -->
        <van-tabbar active="0">
            <van-tabbar-item icon="home-o" @click="goHome">返回</van-tabbar-item>
            <van-tabbar-item icon="good-job-o" :badge="extra.popularity || 0">点赞</van-tabbar-item>
            <van-tabbar-item icon="like-o" :badge="extra.comments || 0">评论</van-tabbar-item>
            <van-tabbar-item 
                :icon="isFavorited ? 'star' : 'star-o'"
                @click="handleFavorite"
            >
                {{ isFavorited ? '已收藏' : '收藏' }}
            </van-tabbar-item>
        </van-tabbar>
    </div>
</template>

<script setup>
import { useRoute, useRouter } from 'vue-router';
import { ref, reactive, onMounted, onUnmounted, nextTick, computed } from "vue"
import http from "@/request/index"
import { isFavorited as checkFavorited, toggleFavorite, isLoggedIn } from "@/utils/favorite"
import { showToast, showDialog } from 'vant'

const route = useRoute()
const router = useRouter()
const news = ref({})
const extra = ref({
    popularity: 0,
    comments: 0,
    short_comments: 0,
    long_comments: 0
})

// 收藏状态
const isFavorited = ref(false)

// 计算新闻ID
const newsId = computed(() => route.params.id)

let link = null

const getNews = async (id) => {
    try {
        let result = await http.get('/api/news/' + id)
        console.log("res=", result)
        news.value = result
        nextTick(() => {
            console.log("******")
            handleStyle(result)
            handleImage(result)
        })
    } catch (error) {
        console.error("获取新闻详情失败:", error)
        showToast('加载新闻详情失败')
    }
}

const handleStyle = (result) => {
    if (result == null) return;
    let { css } = result;
    if (!Array.isArray(css)) return;
    css = css[0];
    console.log("!!!css=", css)
    if (!css) return;
    // 创建<LINK>导入样式
    link = document.createElement('link');
    link.rel = "stylesheet";
    link.href = css;
    document.head.appendChild(link);
};

const handleImage = (result) => {
    if (result == null) return;
    let imgPlaceHolder = document.querySelector('.img-place-holder');
    if (!imgPlaceHolder) return;
    // 创建大图
    let tempImg = new Image;
    tempImg.src = result.image;
    tempImg.onload = () => {
        imgPlaceHolder.appendChild(tempImg);
    };
    tempImg.onerror = () => {
        let parent = imgPlaceHolder.parentNode;
        parent.parentNode.removeChild(parent);
    };
};

// 获取新闻的额外信息（评论和点赞数）
async function getExtra() {
    try {
        // 使用代理访问知乎API获取新闻的额外信息（评论和点赞数）
        // API路径: /api/story-extra/{id} 会被代理到 https://news-at.zhihu.com/api/4/story-extra/{id}
        let result = await http.get(`/api/story-extra/${newsId.value}`)
        console.log("extra=", result)
        extra.value = {
            popularity: result.popularity || 0,  // 点赞数
            comments: result.comments || 0,      // 总评论数
            short_comments: result.short_comments || 0,  // 短评论数
            long_comments: result.long_comments || 0      // 长评论数
        }
    } catch (error) {
        console.error("获取新闻额外信息失败:", error)
        // 如果获取失败，保持默认值（0）
    }
}

// 返回首页
const goHome = () => {
    router.push('/')
}

// 处理收藏点击
const handleFavorite = () => {
    // 检查是否登录
    if (!isLoggedIn()) {
        // 未登录，跳转到登录页面，并保存当前路径以便登录后返回
        showDialog({
            title: '提示',
            message: '您还未登录，请先登录',
            confirmButtonText: '去登录',
            cancelButtonText: '取消'
        }).then(() => {
            router.push({
                path: '/login',
                query: {
                    returnPath: route.fullPath
                }
            })
        }).catch(() => {
            // 用户取消
        })
        return
    }
    
    // 已登录，切换收藏状态
    const newState = toggleFavorite(newsId.value)
    isFavorited.value = newState
    showToast(newState ? '已收藏' : '已取消收藏')
}

onMounted(() => {
    const id = route.params.id
    console.log("*****mounted id=", id)
    
    // 获取新闻详情
    getNews(id)
    
    // 获取额外信息（评论和点赞数）
    getExtra()
    
    // 检查收藏状态
    isFavorited.value = checkFavorited(id)
})

onUnmounted(() => {
    console.log("*****unmounted*****")
    if (link) {
        try {
            document.head.removeChild(link)
        } catch (e) {
            console.error("移除样式失败:", e)
        }
    }
})

</script>

<style lang="scss" scoped>
.detail-box {
    .van-nav-bar{
        height: 50px;
    }

    .news-body{
        flex:1;
        overflow-y: scroll;
    }

    .van-tabbar{
        height: 120px;
    }

    overflow-x: hidden;
    margin: 0;
    padding-bottom: 90px;


}
</style>