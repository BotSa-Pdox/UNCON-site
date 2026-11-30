'use client'

import dynamic from 'next/dynamic'

// The chat widget is only needed once a visitor opens it, so it loads after the page is interactive.
const ChatWidget = dynamic(() => import('@/components/chat-widget').then((m) => m.ChatWidget), { ssr: false })

export function ChatLoader() { return <ChatWidget /> }
