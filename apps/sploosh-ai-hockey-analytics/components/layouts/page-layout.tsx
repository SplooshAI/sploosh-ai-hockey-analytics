'use client'

import { ReactNode } from 'react'
import { MainLayout } from './main-layout'

/**
 * The games page's sidebar and footer around a page that is not about one game. Picking a game or the
 * sidebar title loads the games page, which owns its state from the address.
 */
export function PageLayout({ children, go = (url: string) => window.location.assign(url) }: {
    children: ReactNode
    go?: (url: string) => void
}) {
    return (
        <MainLayout
            openSidebarOnMobile={false}
            showWelcomeBack={false}
            showNewsFooter={false}
            onGameSelect={(gameId) => go(`/?gameId=${gameId}`)}
            onHome={() => go('/')}
        >
            {children}
        </MainLayout>
    )
}
