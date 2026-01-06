<template>
    <div class="login-box">
        <van-nav-bar :title="activeTab === 'login' ? '登录' : '注册'" left-arrow @click-left="$router.go(-1)" />
        <div class="login-content">
            <van-tabs v-model:active="activeTab" @change="onTabChange">
                <van-tab title="登录" name="login">
                    <van-form @submit="onLogin">
                        <van-cell-group inset>
                            <van-field
                                v-model="loginPhone"
                                name="phone"
                                label="手机号"
                                placeholder="请输入手机号"
                                :rules="[
                                    { required: true, message: '请填写手机号' },
                                    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号' }
                                ]"
                            />
                            <van-field
                                v-model="loginPassword"
                                type="password"
                                name="password"
                                label="密码"
                                placeholder="请输入密码"
                                :rules="[{ required: true, message: '请填写密码' }]"
                            />
                        </van-cell-group>
                        <div style="margin: 16px;">
                            <van-button round block type="primary" native-type="submit">
                                登录
                            </van-button>
                        </div>
                    </van-form>
                </van-tab>
                <van-tab title="注册" name="register">
                    <van-form @submit="onRegister">
                        <van-cell-group inset>
                            <van-field
                                v-model="registerPhone"
                                name="phone"
                                label="手机号"
                                placeholder="请输入手机号"
                                :rules="[
                                    { required: true, message: '请填写手机号' },
                                    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号' }
                                ]"
                            />
                            <van-field
                                v-model="verifyCode"
                                name="verifyCode"
                                label="验证码"
                                placeholder="请输入验证码"
                                :rules="[{ required: true, message: '请填写验证码' }]"
                            >
                                <template #button>
                                    <van-button
                                        size="small"
                                        type="primary"
                                        @click="getVerifyCode"
                                        :disabled="!registerPhone || !isValidPhone(registerPhone)"
                                    >
                                        获取验证码
                                    </van-button>
                                </template>
                            </van-field>
                            <van-field
                                v-model="registerPassword"
                                type="password"
                                name="password"
                                label="密码"
                                placeholder="请输入密码"
                                :rules="[
                                    { required: true, message: '请填写密码' },
                                    { min: 6, message: '密码至少6位' }
                                ]"
                            />
                            <van-field name="avatar" label="头像">
                                <template #input>
                                    <van-uploader
                                        v-model="avatarList"
                                        :max-count="1"
                                        :after-read="afterRead"
                                        :before-delete="beforeDelete"
                                    >
                                        <van-button icon="plus" type="primary" size="small">上传头像</van-button>
                                    </van-uploader>
                                </template>
                            </van-field>
                        </van-cell-group>
                        <div style="margin: 16px;">
                            <van-button round block type="primary" native-type="submit">
                                注册
                            </van-button>
                        </div>
                    </van-form>
                </van-tab>
            </van-tabs>
        </div>
    </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { showToast, showSuccessToast } from 'vant'

const router = useRouter()
const route = useRoute()

// Tab切换
const activeTab = ref('login')

// 登录表单
const loginPhone = ref('')
const loginPassword = ref('')

// 注册表单
const registerPhone = ref('')
const verifyCode = ref('')
const registerPassword = ref('')
const avatarList = ref([])
const generatedCode = ref('')

// 验证手机号格式
const isValidPhone = (phone) => {
    return /^1[3-9]\d{9}$/.test(phone)
}

// 生成4位随机验证码
const generateVerifyCode = () => {
    return Math.floor(1000 + Math.random() * 9000).toString()
}

// 获取验证码
const getVerifyCode = () => {
    if (!registerPhone.value) {
        showToast('请输入手机号')
        return
    }
    if (!isValidPhone(registerPhone.value)) {
        showToast('请输入正确的手机号')
        return
    }
    
    // 生成4位随机验证码
    generatedCode.value = generateVerifyCode()
    // 自动填写到表单中
    verifyCode.value = generatedCode.value
    
    showSuccessToast(`验证码已生成: ${generatedCode.value}`)
}

// Tab切换时重置表单
const onTabChange = (name) => {
    if (name === 'login') {
        // 切换到登录时，可以尝试加载保存的手机号
        const savedPhone = localStorage.getItem('userPhone')
        if (savedPhone) {
            loginPhone.value = savedPhone
        }
    } else {
        // 切换到注册时清空表单
        registerPhone.value = ''
        verifyCode.value = ''
        registerPassword.value = ''
        avatarList.value = []
        generatedCode.value = ''
    }
}

// 头像上传后处理
const afterRead = (file) => {
    // 将图片转换为base64保存
    const reader = new FileReader()
    reader.onload = (e) => {
        const base64 = e.target.result
        localStorage.setItem('userAvatar', base64)
        // 触发自定义事件，通知其他组件头像已更新
        window.dispatchEvent(new Event('avatarUpdated'))
    }
    reader.readAsDataURL(file.file)
}

// 删除头像
const beforeDelete = () => {
    localStorage.removeItem('userAvatar')
    return true
}

// 登录提交
const onLogin = (values) => {
    if (!loginPhone.value || !loginPassword.value) {
        showToast('请输入手机号和密码')
        return
    }
    
    // 检查本地是否有该手机号的注册信息
    const savedPhone = localStorage.getItem('userPhone')
    const savedPassword = localStorage.getItem('userPassword')
    
    if (savedPhone === loginPhone.value && savedPassword === loginPassword.value) {
        // 保存登录状态
        localStorage.setItem('isLoggedIn', 'true')
        localStorage.setItem('userPhone', loginPhone.value)
        // 触发登录状态变化事件
        window.dispatchEvent(new Event('loginStatusChanged'))
        // 触发收藏更新事件，加载新账号的收藏
        window.dispatchEvent(new Event('favoriteChanged'))
        
        showSuccessToast('登录成功')
        
        // 登录成功后跳转到Home页面
        setTimeout(() => {
            router.push('/')
        }, 500)
    } else {
        showToast('手机号或密码错误')
    }
}

// 注册提交
const onRegister = (values) => {
    if (!registerPhone.value || !verifyCode.value || !registerPassword.value) {
        showToast('请填写完整信息')
        return
    }
    
    // 验证验证码
    if (verifyCode.value !== generatedCode.value) {
        showToast('验证码错误')
        return
    }
    
    // 检查手机号是否已注册
    const savedPhone = localStorage.getItem('userPhone')
    if (savedPhone === registerPhone.value) {
        showToast('该手机号已注册')
        return
    }
    
    // 保存用户信息到本地
    localStorage.setItem('userPhone', registerPhone.value)
    localStorage.setItem('userPassword', registerPassword.value)
    localStorage.setItem('isLoggedIn', 'true')
    
    // 头像已在afterRead中保存
    // 触发自定义事件，通知其他组件头像已更新
    window.dispatchEvent(new Event('avatarUpdated'))
    // 触发登录状态变化事件
    window.dispatchEvent(new Event('loginStatusChanged'))
    // 触发收藏更新事件，加载新账号的收藏（新账号收藏为空）
    window.dispatchEvent(new Event('favoriteChanged'))
    
    showSuccessToast('注册成功')
    
    // 注册成功后跳转到Home页面
    setTimeout(() => {
        router.push('/')
    }, 500)
}

// 页面加载时，如果有保存的手机号，自动填充
onMounted(() => {
    const savedPhone = localStorage.getItem('userPhone')
    if (savedPhone) {
        loginPhone.value = savedPhone
    }
})
</script>

<style lang="scss" scoped>
.login-box {
    min-height: 100vh;
    background-color: #f7f8fa;
    
    .login-content {
        margin-top: 50px;
        padding: 20px;
    }
}
</style>

