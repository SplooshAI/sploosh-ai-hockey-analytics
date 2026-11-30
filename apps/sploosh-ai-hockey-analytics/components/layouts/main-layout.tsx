'use client'

import { ReactNode, useState, useEffect } from 'react'
import Link from 'next/link'
import Sidebar from './sidebar/sidebar'
import { Menu, ArrowUp } from 'lucide-react'
import { NHLAttribution } from '../shared/nhl-attribution/nhl-attribution'
import { UpdatesSignup } from '../shared/updates/updates-signup'
import { WelcomeBack } from '../shared/welcome-back/welcome-back'
import { SplooshCopyright } from '../shared/sploosh-copyright/sploosh-copyright'

interface MainLayoutProps {
    children: ReactNode
    onGameSelect?: (gameId: number) => void
    onSidebarRefresh?: () => void
    /** What the sidebar's "NHL Games" title does on a page other than the games page */
    onHome?: () => void
    /** The games page opens the sidebar on a phone so a game can be picked; other pages show their content */
    openSidebarOnMobile?: boolean
    showWelcomeBack?: boolean
    /** Off on What's new, which has its own updates signup and should not link to itself */
    showNewsFooter?: boolean
    /** Off on the games page, which offers the signup beside its header */
    footerSignup?: boolean
}

export function MainLayout({ children, onGameSelect, onSidebarRefresh, onHome, openSidebarOnMobile = true, showWelcomeBack = true, showNewsFooter = true, footerSignup = true }: MainLayoutProps) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false)
    const [hasMounted, setHasMounted] = useState(false)

    // Add handler to close sidebar
    const handleOverlayClick = (e: React.MouseEvent) => {
        e.preventDefault()
        setIsSidebarOpen(false)
    }

    // Auto-open sidebar on mobile devices on first load so a game can be picked,
    // unless the URL already names a game (a shared link or QR scan)
    useEffect(() => {
        if (!hasMounted) {
            const isMobile = window.innerWidth < 1024 // 1024px matches our lg breakpoint
            const hasGameInUrl = new URLSearchParams(window.location.search).has('gameId')
            setIsSidebarOpen(openSidebarOnMobile && isMobile && !hasGameInUrl)
            setHasMounted(true)
        }
    }, [hasMounted, openSidebarOnMobile])

    return (
        <div className="flex h-dvh relative">
            {/* Mobile menu button - aligned with header height */}
            <button
                onClick={() => {
                    setIsSidebarOpen(!isSidebarOpen);
                }}
                className="lg:hidden fixed left-4 z-50 p-2 rounded-md bg-background border h-10 my-3"
                style={{ top: '0' }}
            >
                <Menu className="h-6 w-6" />
            </button>

            {/* Overlay - placed before sidebar */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                    onClick={handleOverlayClick}
                    aria-hidden="true"
                />
            )}

            {/* Sidebar */}
            <div className={`
                fixed inset-0 lg:relative
                transform transition-transform duration-200 ease-in-out
                lg:transform-none lg:opacity-100
                ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
                z-40 w-64
            `}>
                <Sidebar onClose={() => setIsSidebarOpen(false)} onGameSelect={onGameSelect} onRefresh={onSidebarRefresh} onHome={onHome} />
            </div>

            {/* Main content */}
            <main className="flex-1 overflow-auto relative" id="main-content">
                <div className="p-4 lg:p-6">
                    {showWelcomeBack && <WelcomeBack />}
                    {children}
                </div>

                {/* Footer */}
                <footer className="mt-8 p-4 lg:p-6 border-t border-border/50 bg-secondary/30 space-y-6">
                    {showNewsFooter && (
                        <>
                            {footerSignup && (
                                <div className="flex justify-center">
                                    <UpdatesSignup place="footer" />
                                </div>
                            )}
                            <div className="flex justify-center">
                                <Link href="/whats-new" className="inline-flex min-h-11 items-center underline text-sm">What&apos;s new</Link>
                            </div>
                        </>
                    )}
                    <SplooshCopyright variant="footer" />
                    <div className="pt-4 border-t border-border/30">
                        <NHLAttribution variant="footer" />
                    </div>
                </footer>

                {/* Scroll to top button - now targets main content */}
                <button
                    onClick={() => {
                        document.getElementById('main-content')?.scrollTo({
                            top: 0,
                            behavior: 'smooth'
                        });
                    }}
                    className="fixed bottom-8 right-8 bg-primary hover:bg-primary/90 text-primary-foreground p-4 rounded-full shadow-lg flex items-center justify-center z-50"
                    aria-label="Scroll to top"
                >
                    <ArrowUp className="h-6 w-6" />
                </button>
            </main>
        </div>
    )
} 