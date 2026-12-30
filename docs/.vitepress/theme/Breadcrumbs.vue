<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'

const { page } = useData()

const labels = {
  en: { home: 'Home', guide: 'Guide', apps: 'Apps' },
  zh: { home: '首页', guide: '使用指南', apps: '应用' },
  ja: { home: 'ホーム', guide: 'ガイド', apps: 'アプリ' },
} as const

const locale = computed<'en' | 'zh' | 'ja'>(() => {
  // Unlike route.path, this never includes the GitHub Pages base directory.
  const path = page.value.relativePath
  if (path.startsWith('zh/')) return 'zh'
  if (path.startsWith('ja/')) return 'ja'
  return 'en'
})

const slug = computed(() => page.value.relativePath.replace(/^(zh|ja)\//, ''))
const homeLink = computed(() => (locale.value === 'en' ? '/' : `/${locale.value}/`))

const crumbs = computed(() => {
  const items: Array<{ text: string; link: string }> = [
    { text: labels[locale.value].home, link: homeLink.value },
  ]
  if (/^guide\/(mobile|online|slide|files)\.md$/.test(slug.value)) {
    items.push({ text: labels[locale.value].apps, link: `${homeLink.value}guide/editions` })
  } else if (slug.value.startsWith('guide/') && slug.value !== 'guide/introduction.md') {
    items.push({ text: labels[locale.value].guide, link: `${homeLink.value}guide/introduction` })
  }
  const title = page.value.title
  if (title) items.push({ text: title, link: '' })
  return items
})
</script>

<template>
  <nav
    v-if="slug !== 'index.md' && !page.isNotFound && crumbs.length > 1"
    class="mm-crumbs"
    aria-label="Breadcrumb"
  >
    <ol>
      <li v-for="(crumb, index) in crumbs" :key="`${crumb.text}-${index}`">
        <a v-if="crumb.link && index < crumbs.length - 1" :href="withBase(crumb.link)">
          {{ crumb.text }}
        </a>
        <span v-else aria-current="page">{{ crumb.text }}</span>
        <span v-if="index < crumbs.length - 1" class="mm-crumbs__sep" aria-hidden="true">/</span>
      </li>
    </ol>
  </nav>
</template>
