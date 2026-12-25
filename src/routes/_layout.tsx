import {
  AlarmClock,
  Bell,
  BookLock,
  BookOpen,
  Briefcase,
  Calculator,
  CalendarDays,
  Castle,
  ChevronLeft,
  Compass,
  FlaskConical,
  LogOut,
  Map as MapIcon,
  Menu,
  MessageCircle,
  RotateCcw,
  UserRoundPen,
  X,
} from "lucide-react";
import { Link, Outlet, createFileRoute, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ComponentType } from "react";
import { toast } from "sonner";

import { api, USE_MOCK_API } from "@/lib/api";

import { LogoLockup } from "@/components/Brand";
import { SiteFooter } from "@/components/Footer";
import { Owl } from "@/components/Owl";
import { UserAvatar } from "@/components/UserAvatar";
import { DemoBadge } from "@/components/StatusPill";
import { MissingHousePrompt } from "@/components/HouseSelector";
import { getHouseDefinition } from "@/config/houses";
import { useApp } from "@/state/app-state";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { VantaFogBackground } from "@/components/VantaFogBackground";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface NavItem {
  to: string;
  label: string;
  hint: string;
  icon: ComponentType<{ className?: string }>;
}

const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Career & Skill Development",
    items: [
      { to: "/dashboard", label: "The Great Hall", hint: "Main dashboard", icon: Castle },
      { to: "/map", label: "The Marauder Map", hint: "Career-readiness roadmap", icon: MapIcon },
      { to: "/potion-lab", label: "Potion Lab", hint: "Personalized learning plans", icon: FlaskConical },
      { to: "/opportunities", label: "Accio Opportunities", hint: "Jobs & internships", icon: Briefcase },
      { to: "/restricted-section", label: "The Restricted Section", hint: "Curated learning resources", icon: BookLock },
      { to: "/spellbook", label: "Spellbook", hint: "Academic materials & quizzes", icon: BookOpen },
    ],
  },
  {
    group: "Academic Life",
    items: [
      { to: "/marauder-mode", label: "Marauder Mode", hint: "Semester planner & deadlines", icon: CalendarDays },
      { to: "/grades", label: "Accio Grades", hint: "CGPA goal calculator", icon: Calculator },
      { to: "/owl-panic-room", label: "OWL Panic Room", hint: "Last-minute exam rescue", icon: AlarmClock },
    ],
  },
  {
    group: "AI Companion",
    items: [
      { to: "/professor", label: "Professor Who?", hint: "AI study & career assistant", icon: MessageCircle },
    ],
  },
];

function findLabel(pathname: string): string {
  for (const g of NAV) for (const i of g.items) if (i.to === pathname) return i.label;
  return "Alohomora!";
}

function SidebarContent({
  collapsed,
  studentName,
  avatarUrl,
  house,
  houseLabel,
  onNavigate,
  onSignOut,
}: {
  collapsed: boolean;
  studentName: string;
  avatarUrl?: string | null | undefined;
  house?: string | null | undefined;
  houseLabel?: string | undefined;
  onNavigate?: () => void;
  onSignOut: () => void;
}) {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  return (
    <nav aria-label="Main navigation" className="flex h-full flex-col overflow-y-auto pb-4">
      <div className={cn("flex items-center px-4 pt-5 pb-4", collapsed && "justify-center px-2")}>
        <Link to="/dashboard" onClick={onNavigate} aria-label="Alohomora! home">
          {collapsed ? (
            <img
              src="/favicon.png"
              alt="Alohomora!"
              width={34}
              height={34}
              className="rounded-lg bg-gold/10 p-0.5"
            />
          ) : (
            <LogoLockup size={34} wordmarkClassName="text-lg text-cream" />
          )}
        </Link>
      </div>
      {NAV.map((group) => (
        <div key={group.group} className="mb-3">
          {!collapsed && (
            <p className="px-5 pb-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-fairy/70">
              {group.group}
            </p>
          )}
          <ul className="space-y-1 px-3">
            {group.items.map((item) => {
              const active = pathname === item.to;
              return (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                    className={cn(
                      "group flex items-center gap-3.5 rounded-xl px-3.5 py-3 text-base transition-colors min-h-[48px]",
                      active
                        ? "bg-gold/20 text-gold shadow-[inset_0_0_0_1px_oklch(0.852_0.107_88.5/0.35)] font-semibold"
                        : "text-cream/85 hover:bg-lavender/10 hover:text-cream",
                      collapsed && "justify-center px-0",
                    )}
                  >
                    <item.icon className={cn("size-5 shrink-0", active ? "text-gold" : "text-lavender group-hover:text-gold")} />
                    {!collapsed && (
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-semibold text-base leading-tight">{item.label}</span>
                        <span className="truncate text-sm text-fairy/80">{item.hint}</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <div className="mt-auto space-y-2 px-3 pt-3 border-t border-gold/15">
        <Link
          to="/profile"
          onClick={onNavigate}
          className={cn(
            "flex items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-lavender/10",
            collapsed && "justify-center px-0",
          )}
        >
          <UserAvatar name={studentName} avatarUrl={avatarUrl} house={house} size="sm" />
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-cream">
                {studentName || "Student"}
              </span>
              <span className="block truncate text-xs text-fairy/75">
                {houseLabel || "My Profile"}
              </span>
            </span>
          )}
        </Link>

        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            onSignOut();
          }}
          title={collapsed ? "Sign out" : undefined}
          className={cn(
            "group flex w-full items-center gap-3.5 rounded-xl px-3.5 py-3 text-base font-medium text-cream/85 transition-colors hover:bg-destructive/20 hover:text-cream min-h-[48px]",
            collapsed && "justify-center px-0",
          )}
        >
          <LogOut className="size-5 shrink-0 text-lavender group-hover:text-gold" />
          {!collapsed && <span>{USE_MOCK_API ? "Sign out (demo)" : "Sign out"}</span>}
        </button>
      </div>
    </nav>
  );
}

function DashboardShell() {
  const { state, profileLoaded, setHouse, signOut, resetDemo } = useApp();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [unread, setUnread] = useState(3);
  const houseDef = getHouseDefinition(state.profile.house);
  const needsHouseSelection = profileLoaded && !state.profile.house;

  async function handleSignOut() {
    await signOut();
    toast.success("Signed out successfully. The owl waves goodbye. ✦");
    navigate({ to: "/" });
  }

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const label = findLabel(pathname);

  const notifications = [
    { id: "n1", title: "New quest unlocked", body: "APIs & deployment quest is ready in your Potion Lab.", time: "2h ago" },
    { id: "n2", title: "Deadline approaching", body: "Algorithm assignment 3 (CSE 331) is due soon.", time: "Today" },
    { id: "n3", title: "The Restricted Section", body: "New free resources matched to your skill gaps.", time: "Yesterday" },
  ];

  return (
    <div className="relative min-h-screen bg-transparent">
      {/* Vanta FOG WebGL canvas mounted once behind all authenticated routes */}
      <VantaFogBackground />

      {/* One-time Hogwarts House prompt for existing users without a saved House */}
      <MissingHousePrompt
        open={needsHouseSelection}
        onSelectHouse={async (chosenHouse) => {
          await setHouse(chosenHouse);
          const def = getHouseDefinition(chosenHouse);
          toast.success(`Welcome to ${def?.name ?? chosenHouse}! Your theme is saved.`);
        }}
      />

      {/* Desktop sidebar */}
      <aside
        className={cn(
          "plum-panel fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-gold/15 transition-[width] duration-200 md:flex",
          collapsed ? "w-[72px]" : "w-[272px]",
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          studentName={state.profile.name || "Student"}
          avatarUrl={state.profile.avatarUrl}
          house={state.profile.house}
          houseLabel={houseDef?.name}
          onSignOut={handleSignOut}
        />
        <button
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3.5 top-6 z-50 flex size-8 items-center justify-center rounded-full border border-gold/40 bg-plum text-gold transition-transform hover:scale-110"
        >
          <ChevronLeft className={cn("size-5 transition-transform", collapsed && "rotate-180")} />
        </button>
      </aside>

      {/* Mobile drawer */}
      <div className={cn("fixed inset-0 z-50 md:hidden", drawerOpen ? "" : "pointer-events-none")}>
        <div
          className={cn(
            "absolute inset-0 bg-plum-deep/60 backdrop-blur-sm transition-opacity",
            drawerOpen ? "opacity-100" : "opacity-0",
          )}
          onClick={() => setDrawerOpen(false)}
          aria-hidden
        />
        <aside
          className={cn(
            "plum-panel absolute inset-y-0 left-0 w-80 border-r border-gold/15 shadow-2xl transition-transform duration-300",
            drawerOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          <button
            onClick={() => setDrawerOpen(false)}
            aria-label="Close navigation"
            className="absolute right-3 top-4 flex size-9 items-center justify-center rounded-full text-cream/80 hover:bg-lavender/10"
          >
            <X className="size-5" />
          </button>
          <SidebarContent
            collapsed={false}
            studentName={state.profile.name || "Student"}
            avatarUrl={state.profile.avatarUrl}
            house={state.profile.house}
            houseLabel={houseDef?.name}
            onNavigate={() => setDrawerOpen(false)}
            onSignOut={handleSignOut}
          />
        </aside>
      </div>

      {/* Main column */}
      <div className={cn("flex min-h-screen flex-col transition-[padding] duration-200", collapsed ? "md:pl-[72px]" : "md:pl-[272px]")}>
        <header className="sticky top-0 z-30 border-b border-gold-muted/25 bg-[#FFF9EF]/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1440px] items-center gap-4 px-4 sm:px-6 xl:px-8">
            <button
              className="flex size-9 items-center justify-center rounded-lg text-plum hover:bg-gold/20 md:hidden"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="size-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
              <Link to="/dashboard" className="hidden text-muted-foreground transition-colors hover:text-foreground sm:inline">
                Alohomora!
              </Link>
              <span className="hidden text-gold-muted sm:inline" aria-hidden>
                /
              </span>
              <span className="truncate font-display font-semibold tracking-wide text-foreground">{label}</span>
            </nav>
            <div className="ml-auto flex items-center gap-1.5">
              <DemoBadge className="hidden sm:inline-flex" />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="relative flex size-9 items-center justify-center rounded-full text-plum transition-colors hover:bg-gold/20"
                    aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
                  >
                    <Bell className="size-[18px]" />
                    {unread > 0 && (
                      <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-destructive-foreground">
                        {unread}
                      </span>
                    )}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                  <DropdownMenuLabel className="flex items-center justify-between">
                    <span className="font-display tracking-wide">Notifications</span>
                    <button
                      className="text-xs font-medium text-gold-muted hover:underline"
                      onClick={() => {
                        setUnread(0);
                        toast.success("All caught up — the owl approves.");
                      }}
                    >
                      Mark all read
                    </button>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {notifications.map((n) => (
                    <DropdownMenuItem key={n.id} className="flex flex-col items-start gap-0.5 py-2.5">
                      <span className="text-sm font-semibold text-foreground">{n.title}</span>
                      <span className="text-xs text-muted-foreground">{n.body}</span>
                      <span className="text-[10px] uppercase tracking-wider text-fairy">{n.time} · demo</span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="flex items-center gap-2 rounded-full border border-gold-muted/30 bg-card py-1 pl-1 pr-2.5 transition-colors hover:bg-gold/15"
                    aria-label="Profile menu"
                  >
                    <UserAvatar
                      name={state.profile.name || "Student"}
                      avatarUrl={state.profile.avatarUrl}
                      house={state.profile.house}
                      size="xs"
                    />
                    <span className="hidden max-w-24 truncate text-xs font-semibold text-plum sm:inline">
                      {state.profile.name || "Student"}
                    </span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel>
                    <p className="text-sm font-semibold">{state.profile.name || "Student"}</p>
                    <p className="text-xs font-normal text-muted-foreground">
                      {houseDef ? `${houseDef.name} · ` : ""}
                      {state.profile.degree || "University Student"}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate({ to: "/profile" })}>
                    <UserRoundPen className="size-4" /> Profile & House Theme
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate({ to: "/onboarding", hash: "skills" })}>
                    <Compass className="size-4" /> Edit career & skills
                  </DropdownMenuItem>
                  {USE_MOCK_API && (
                    <DropdownMenuItem
                      onClick={() => {
                        resetDemo();
                        toast.success("Fresh parchment! Demo data has been reset.");
                      }}
                    >
                      <RotateCcw className="size-4" /> Reset demo data
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut}>
                    <LogOut className="size-4" /> {USE_MOCK_API ? "Sign out (demo)" : "Sign out"}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {!state.onboarded && (
          <div className="border-b border-gold-muted/25 bg-gold/20">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-2 px-4 sm:px-6 xl:px-8 py-2 text-sm sm:text-base">
              <Owl size={26} animate={false} alt="" />
              <span className="text-plum">The Keykeeper wants to know you — finish the 2-minute tour to personalize your map.</span>
              <Button asChild size="sm" variant="link" className="ml-auto h-auto p-0 text-plum underline text-sm sm:text-base">
                <Link to="/onboarding">Take the tour</Link>
              </Button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 xl:px-8 py-8 sm:py-12">
          <Outlet />
        </main>

        <SiteFooter variant="app" />
      </div>
    </div>
  );
}

export const Route = createFileRoute("/_layout")({
  beforeLoad: async () => {
    if (!USE_MOCK_API) {
      const user = await api.auth.getCurrentUser();
      if (!user) {
        throw redirect({ to: "/login" });
      }
      return { user };
    }
  },
  component: DashboardShell,
});
