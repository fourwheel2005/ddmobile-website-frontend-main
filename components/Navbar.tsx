"use client";
import { useState, useEffect, useRef } from 'react';
import { isChromelessPath } from "@/lib/chromeless";
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ShoppingCart, User, UserRound, LogOut, FileText, LayoutDashboard,
  Home, Smartphone, CreditCard, Phone, ChevronDown, Banknote, HandCoins, Search, Heart, Star, Menu, X, MessageCircle, ChevronRight
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { useCart } from '@/context/CartContext';
import NotificationBell from '@/components/NotificationBell';
import IntentGate from '@/components/IntentGate';
import { SERVICES } from '@/lib/services';
import { clearSession, syncSessionCookie } from '@/lib/session';
import { WEB_CHECKOUT } from '@/lib/commerce';
import { hasAdminAccess } from '@/lib/roles';

import { LINE_URL } from "@/lib/contact";
import { useSavedProducts } from "@/lib/useSavedProducts";
import ProductPicker from "./store/ProductPicker";
import StoreDialog from "./store/StoreDialog";
import styles from "./store/StorefrontNav.module.css";

interface UserData {
  email: string;
  role: string;
  name?: string;
}

export default function Navbar() {
  const pathname = usePathname();
  const { count, clear } = useCart();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { ids } = useSavedProducts();
  const [panel, setPanel] = useState<"search" | "saved" | "menu" | null>(null);
  const close = () => { setPanel(null); setIsProfileOpen(false); };
  const profileRef = useRef<HTMLDivElement>(null);

  // ปิดเมนูบัญชีเมื่อคลิกนอก/กด Esc (a11y — เดิมปิดได้แค่กดปุ่มซ้ำ)
  useEffect(() => {
    if (!isProfileOpen) return;
    const onDown = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setIsProfileOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsProfileOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [isProfileOpen]);

  useEffect(() => {
    const checkAuthStatus = () => {
      syncSessionCookie();   // ล็อกอินค้างไว้ก่อนมีกำแพงสมาชิก → ได้ cookie โดยไม่ต้องล็อกอินใหม่
      let storedUser: string | null;
      try { storedUser = localStorage.getItem("user"); }
      catch { setUserData(null); return; }
      if (!storedUser) { setUserData(null); return; }
      try {
        setUserData(JSON.parse(storedUser));
      } catch {
        // ข้อมูลใน localStorage เพี้ยน → ล้างทิ้ง กันทั้ง Navbar (และทุกหน้า) พังจาก parse error
        localStorage.removeItem('user');
        setUserData(null);
      }
    };
    checkAuthStatus();
    window.addEventListener('storage', checkAuthStatus);
    return () => window.removeEventListener('storage', checkAuthStatus);
  }, [pathname]);

  const handleLogout = () => {
    api.post('/auth/logout').catch(() => { /* เคลียร์ฝั่ง server (cookie) — ล้มก็ไม่เป็นไร */ });
    clear();                              // ล้างตะกร้าตอนออกจากระบบ (กันตะกร้าค้างให้บัญชีถัดไป)
    localStorage.removeItem('dd_cart');   // ล้าง storage ทันที เผื่อ effect ยังไม่ flush ก่อน reload
    clearSession();                       // token + user + cookie กำแพงสมาชิก
    setUserData(null);
    setIsProfileOpen(false);
    toast.success("ออกจากระบบเรียบร้อยแล้ว");
    window.location.href = "/";
  };

  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented ||
          document.querySelector('dialog[open], [role="dialog"]') ||
          (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.closest("input,select,textarea")))) return;
      const trigger = document.getElementById("storefront-search");
      if (!trigger) return;
      event.preventDefault();
      trigger.focus();
      trigger.click();
    };
    const onBack = () => close();
    document.addEventListener("keydown", shortcut);
    window.addEventListener("popstate", onBack);
    return () => {
      document.removeEventListener("keydown", shortcut);
      window.removeEventListener("popstate", onBack);
    };
  }, []);

  // Safari does not focus buttons on pointer clicks. Give the modal a return target.
  const showPanel = (button: HTMLButtonElement, next: NonNullable<typeof panel>) => {
    button.focus({ preventScroll: true });
    setIsProfileOpen(false);
    setPanel(next);
  };

  const openSearch = (button: HTMLButtonElement) => {
    const input = document.getElementById("catalog-search");
    if (input) {
      input.focus({ preventScroll: true });
      input.scrollIntoView({ block: "center" });
    } else {
      showPanel(button, "search");
    }
  };

  // หลังบ้าน = app shell ของตัวเอง · หน้า Landing ยิงแอด + หน้าประกาศค่างวด = หน้าเดี่ยวไม่มีเมนู (lib/chromeless)
  if (pathname.startsWith('/admin') || isChromelessPath(pathname)) return null;

  const navLinks = [
    { name: 'หน้าหลัก', href: '/', icon: Home, dock: "หน้าหลัก" },
    { name: 'สินค้าทั้งหมด', href: '/products', icon: Smartphone, dock: "สินค้า" },
    { name: 'ผ่อนสินค้า', href: '/installments', icon: CreditCard, dock: "วิธีผ่อน" },
    { name: SERVICES.SELL.navLabel, href: SERVICES.SELL.href, icon: HandCoins },
    { name: SERVICES.BALLOON.navLabel, full: SERVICES.BALLOON.label, tiny: 'ผ่อนบอลลูน', href: SERVICES.BALLOON.href, icon: Banknote },
    { name: 'รีวิวลูกค้า', href: '/reviews', icon: Star, dock: "รีวิว" },
    { name: 'ติดต่อเรา', href: '/contact', icon: Phone, dock: "ติดต่อ" },
  ];

  const isActive = (href: string) =>
    pathname === href || (href !== '/' && pathname.startsWith(href + '/'));

  const accountLinks = userData && <>
    <div className="border-b border-border-subtle px-4 py-3">
      <p className="text-xs text-text-muted">เข้าสู่ระบบในชื่อ</p>
      <p className="truncate text-sm font-semibold text-text-heading">{userData.name || "ลูกค้าทั่วไป"}</p>
      <p className="truncate text-xs text-text-muted">{userData.email}</p>
    </div>
    {hasAdminAccess(userData.role) && (
      <Link href="/admin" onClick={close} className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-text-body transition-colors hover:bg-bg-subtle lg:hidden">
        <LayoutDashboard size={16} className="text-yellow-hover" /> หลังบ้าน
      </Link>
    )}
    {userData.role === "ROLE_EMPLOYEE" && (
      <Link href="/employee" onClick={close} className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-text-body transition-colors hover:bg-bg-subtle lg:hidden">
        <LayoutDashboard size={16} className="text-yellow-hover" /> งานของฉัน
      </Link>
    )}
    <Link href="/profile" onClick={close} className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-text-body transition-colors hover:bg-bg-subtle">
      <UserRound size={16} /> โปรไฟล์ของฉัน
    </Link>
    <Link href="/orders" onClick={close} className="flex items-center gap-3 px-4 py-3 text-sm font-medium text-text-body transition-colors hover:bg-bg-subtle">
      <FileText size={16} /> คำสั่งซื้อของฉัน
    </Link>
    <button onClick={handleLogout} className="flex w-full items-center gap-3 border-t border-border-subtle px-4 py-3 text-left text-sm font-medium text-error-text transition-colors hover:bg-error-bg">
      <LogOut size={16} /> ออกจากระบบ
    </button>
  </>;

  return (
    <>
      {/* ป๊อปอัพคัดกรองบริการที่สนใจ (เข้าครั้งแรกสุด) */}
      <IntentGate />

      <header className={styles.header} data-storefront>
        <div className={styles.bar}>
          <Link href="/" className={styles.logo} aria-label="DD Mobile หน้าหลัก">
            <Image src="/images/logo.png" alt="" width={40} height={40} />
            <span className="logo-dd">DD<span className="text-yellow-hover">MOBILE</span></span>
          </Link>
          <button id="storefront-search" data-catalog={pathname === "/products" || undefined} type="button" aria-label="ค้นหาสินค้า" className={styles.search} onClick={event => openSearch(event.currentTarget)}>
            <Search size={21} aria-hidden /><span>ค้นหา iPhone รุ่น สี หรือความจุ</span><kbd>/</kbd>
          </button>
          <a className={styles.line} href={LINE_URL} target="_blank" rel="noopener noreferrer" aria-label="ทัก LINE">
            <MessageCircle size={21} fill="#ffd400" aria-hidden /> <span>ทัก LINE</span>
          </a>
          <button type="button" className={styles.icon} onClick={event => showPanel(event.currentTarget, "saved")}
            aria-label={`รายการที่ถูกใจ ${ids.length} รายการ`} aria-haspopup="dialog">
            <Heart size={22} aria-hidden />
            {ids.length > 0 && <span className={styles.counter}>{ids.length}</span>}
          </button>
          <div className={styles.actions}>
            {hasAdminAccess(userData?.role) && (
              <Link href="/admin" className="btn-ghost hidden lg:inline-flex">
                <LayoutDashboard size={16} className="text-yellow-hover" /> หลังบ้าน
              </Link>
            )}
            {userData?.role === "ROLE_EMPLOYEE" && (
              <Link href="/employee" className="btn-ghost hidden lg:inline-flex">
                <LayoutDashboard size={16} className="text-yellow-hover" /> งานของฉัน
              </Link>
            )}

            {userData && <NotificationBell />}

            {/* ปิดการสั่งบนเว็บ → โชว์เฉพาะคนที่ยังมีของค้างในตะกร้า (ส่งรายการเดิมเข้า LINE ได้ ของไม่หาย) */}
            {(WEB_CHECKOUT || count > 0) && (
              <Link href="/cart" aria-label="ตะกร้าสินค้า" className="relative rounded-full p-2 text-text-muted transition-colors hover:bg-bg-subtle hover:text-text-heading">
                <ShoppingCart size={20} />
                {count > 0 && (
                  <span key={count} className="dd-pop absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-yellow px-1 text-[11px] font-bold text-[#1a1a1a]">{count}</span>
                )}
              </Link>
            )}

            {userData ? (
              <div className="relative hidden md:block" ref={profileRef}>
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  aria-label="เมนูบัญชีผู้ใช้"
                  aria-haspopup="menu"
                  aria-expanded={isProfileOpen}
                  className="flex items-center gap-2 rounded-full border border-border-default py-1.5 pl-1.5 pr-3 text-sm text-text-body transition-colors hover:border-yellow"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-yellow text-xs font-bold uppercase text-[#1a1a1a]">
                    {userData.name ? userData.name.charAt(0) : (userData.email ? userData.email.charAt(0) : "U")}
                  </span>
                  <span className="hidden max-w-[100px] truncate font-medium sm:inline">{userData.name || userData.email}</span>
                  <ChevronDown size={16} className={`transition-transform ${isProfileOpen ? "rotate-180" : ""}`} />
                </button>

                <AnimatePresence>
                  {isProfileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 z-10 mt-2 w-60 overflow-hidden rounded-2xl border border-border-default bg-white py-2 shadow-[var(--shadow-hover)]"
                    >
                      {accountLinks}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link href="/login" aria-label="เข้าสู่ระบบ" className={styles.login}>
                <User size={16} /> <span className="hidden sm:inline">เข้าสู่ระบบ</span>
              </Link>
            )}
          </div>
          <button type="button" className={styles.menuToggle} onClick={event => showPanel(event.currentTarget, "menu")}
            aria-label="เปิดเมนู" aria-haspopup="dialog" aria-expanded={panel === "menu"}>
            <Menu aria-hidden />
          </button>
        </div>
        <nav className={styles.categories} aria-label="หมวดหมู่หลัก">
          <div>
            {navLinks.map(link => (
              <Link key={link.href} href={link.href} title={link.full}
                aria-current={isActive(link.href) ? "page" : undefined}>
                {link.tiny ?? link.name}
              </Link>
            ))}
          </div>
        </nav>
      </header>

      <nav className={`mobile-nav ${styles.dock}`} aria-label="ทางลัดมือถือ">
        {navLinks.filter(link => link.dock).map(link => (
          <Link key={link.href} href={link.href} aria-label={link.name}
            aria-current={isActive(link.href) ? "page" : undefined}>
            <link.icon size={21} aria-hidden />
            {link.dock}
          </Link>
        ))}
      </nav>
      {panel === "menu" && (
        <StoreDialog titleId="store-menu" onDismiss={close}>
          <div className={styles.heading}>
            <h2 id="store-menu">เมนู</h2>
            <button className={styles.icon} onClick={close} aria-label="ปิด"><X /></button>
          </div>
          <nav className={styles.menuList} aria-label="หมวดหมู่ทั้งหมด">
            {navLinks.map(link => (
              <Link key={link.href} href={link.href} onClick={close}
                aria-current={isActive(link.href) ? "page" : undefined}>
                <link.icon size={19} /> {link.full ?? link.name} <ChevronRight size={16} />
              </Link>
            ))}
            <a href={LINE_URL} target="_blank" rel="noopener noreferrer" onClick={close}>
              <MessageCircle size={19} /> ทัก LINE <ChevronRight size={16} />
            </a>
          </nav>
          {accountLinks || <Link href="/login" className="btn-primary mt-4 w-full" onClick={close}>
            <User size={18} /> เข้าสู่ระบบ
          </Link>}
        </StoreDialog>
      )}
      {(panel === "search" || panel === "saved") && <ProductPicker mode={panel} close={close} />}
    </>
  );
}
