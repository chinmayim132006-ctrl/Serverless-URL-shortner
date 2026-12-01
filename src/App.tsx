/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AppSection,
  DeviceType,
  LinkRecord,
  ToastMessage,
  TtlOption,
} from './types/link';
import {
  STORAGE_KEY,
  applyVisitToLinks,
  createLinkRecord,
  createServerLink,
  deleteServerLink,
  fetchServerLinks,
  findLinkByCode,
  loadLinks,
  recordServerVisit,
  resetDemoLinks,
  resetServerLinks,
  saveLinks,
} from './store/linkStorage';
import { extractRouteShortCode } from './utils/links';
import { AmbientHero } from './components/AmbientHero';
import { TopToolbar } from './components/TopToolbar';
import { ShortenView } from './components/ShortenView';
import { AnalyticsView } from './components/AnalyticsView';
import { ManageView } from './components/ManageView';
import { QrSheetModal } from './components/QrSheetModal';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { TestCodeModal } from './components/TestCodeModal';
import { RedirectFlowView } from './components/RedirectFlowView';
import { ToastPill } from './components/ToastPill';

export default function App() {
  const [links, setLinks] = useState<LinkRecord[]>(() => loadLinks());
  const [showHero, setShowHero] = useState<boolean>(() => !extractRouteShortCode());
  const [activeSection, setActiveSection] = useState<AppSection>(AppSection.Shorten);
  const [analyticsAlias, setAnalyticsAlias] = useState<string | null>(null);
  const [latestCreatedId, setLatestCreatedId] = useState<string | null>(null);

  const [qrModalState, setQrModalState] = useState<{
    record: LinkRecord | null;
    isNewCreation: boolean;
  }>({ record: null, isNewCreation: false });
  const [deleteTarget, setDeleteTarget] = useState<LinkRecord | null>(null);
  const [testModalOpen, setTestModalOpen] = useState(false);

  const [redirectState, setRedirectState] = useState<{
    code: string;
    isDirectUrlEntry: boolean;
  } | null>(() => {
    const code = extractRouteShortCode();
    return code ? { code, isDirectUrlEntry: true } : null;
  });

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: `${Date.now()}-${Math.random()}`, text });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  useEffect(() => {
    saveLinks(links);
  }, [links]);

  const syncFromServer = useCallback(async () => {
    const serverLinks = await fetchServerLinks();
    if (serverLinks) {
      setLinks(serverLinks);
    }
  }, []);

  useEffect(() => {
    void syncFromServer();
  }, [syncFromServer]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setLinks(loadLinks());
      }
    };
    const handlePopOrHash = () => {
      const code = extractRouteShortCode();
      setRedirectState(code ? { code, isDirectUrlEntry: true } : null);
    };
    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void syncFromServer();
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('popstate', handlePopOrHash);
    window.addEventListener('hashchange', handlePopOrHash);
    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('popstate', handlePopOrHash);
      window.removeEventListener('hashchange', handlePopOrHash);
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
    };
  }, [syncFromServer]);

  const latestCreatedRecord = useMemo(
    () => (latestCreatedId ? links.find((l) => l.id === latestCreatedId) ?? null : null),
    [links, latestCreatedId]
  );

  const handleCopy = useCallback(
    async (text: string, label = 'Copied to clipboard') => {
      try {
        await navigator.clipboard.writeText(text);
        showToast(label);
      } catch {
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        try {
          document.execCommand('copy');
          showToast(label);
        } finally {
          document.body.removeChild(textarea);
        }
      }
    },
    [showToast]
  );

  const handleCreateLink = useCallback(
    async (params: {
      targetUrl: string;
      customAlias: string;
      ttlOption: TtlOption;
      maxClicks: number | null;
      password: string;
    }) => {
      const serverResult = await createServerLink(params);
      if (serverResult.error) {
        throw new Error(serverResult.error);
      }

      const record =
        serverResult.record ??
        (await createLinkRecord({
          ...params,
          existingLinks: links,
        }));

      setLinks((prev) => [record, ...prev]);
      setLatestCreatedId(record.id);
      setAnalyticsAlias(record.alias);
      showToast('Short link created');
      return record;
    },
    [links, showToast]
  );

  const handleRecordVisit = useCallback((alias: string, device: DeviceType) => {
    setLinks((prev) => applyVisitToLinks(prev, alias, device));
    void recordServerVisit(alias, device).then((updated) => {
      if (updated) {
        setLinks((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      }
    });
  }, []);

  const handleUnlockRecord = useCallback((updated: LinkRecord) => {
    setLinks((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  }, []);

  const handleSimulateVisit = useCallback(
    (alias: string, device: DeviceType) => {
      const target = findLinkByCode(links, alias);
      if (target && target.maxClicks !== null && target.clicks >= target.maxClicks) {
        showToast('Click limit reached');
        return;
      }
      setLinks((prev) => applyVisitToLinks(prev, alias, device));
      void recordServerVisit(alias, device).then((updated) => {
        if (updated) {
          setLinks((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        }
      });
      showToast(`Recorded ${device} click on /${alias}`);
    },
    [links, showToast]
  );

  const handleConfirmDelete = useCallback(
    (id: string) => {
      setLinks((prev) => prev.filter((item) => item.id !== id));
      if (latestCreatedId === id) {
        setLatestCreatedId(null);
      }
      setDeleteTarget(null);
      showToast('Short link deleted');
      void deleteServerLink(id);
    },
    [latestCreatedId, showToast]
  );

  const handleResetDemo = useCallback(async () => {
    const serverSeeded = await resetServerLinks();
    const seeded = serverSeeded ?? resetDemoLinks();
    setLinks(seeded);
    setLatestCreatedId(null);
    setAnalyticsAlias(seeded[0]?.alias ?? null);
    showToast('Demo links restored');
  }, [showToast]);

  const handleLaunchRedirect = useCallback((code: string) => {
    setRedirectState({ code, isDirectUrlEntry: false });
  }, []);

  const handleExitRedirect = useCallback(() => {
    setRedirectState(null);
    setShowHero(false);
    if (typeof window !== 'undefined' && extractRouteShortCode()) {
      window.history.replaceState(null, '', '/');
    }
  }, []);

  if (redirectState) {
    const matched = findLinkByCode(links, redirectState.code);
    return (
      <>
        <RedirectFlowView
          code={redirectState.code}
          record={matched}
          isDirectUrlEntry={redirectState.isDirectUrlEntry}
          onRecordVisit={handleRecordVisit}
          onUnlockRecord={handleUnlockRecord}
          onExit={handleExitRedirect}
        />
        <ToastPill toast={toast} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F]">
      <AnimatePresence mode="wait">
        {showHero ? (
          <motion.div
            key="ambient-hero-screen"
            initial={{ opacity: 0, scale: 1.015 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          >
            <AmbientHero
              totalLinks={links.length}
              onEnter={() => {
                setShowHero(false);
                setActiveSection(AppSection.Shorten);
              }}
            />
          </motion.div>
        ) : (
          <motion.div
            key="workspace-shell"
            initial={{ opacity: 0, y: 12, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.985 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="flex min-h-screen flex-col"
          >
            <TopToolbar
              activeSection={activeSection}
              onChangeSection={setActiveSection}
              onOpenTestCode={() => setTestModalOpen(true)}
              onReturnToHero={() => setShowHero(true)}
            />

            <main className="flex flex-1 items-start justify-center px-4 py-6 sm:px-6 sm:py-7">
              <AnimatePresence mode="wait">
                {activeSection === AppSection.Shorten && (
                  <motion.div
                    key="section-shorten"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full"
                  >
                    <ShortenView
                      links={links}
                      latestCreated={latestCreatedRecord}
                      onCreateLink={handleCreateLink}
                      onCreated={(record) => setQrModalState({ record, isNewCreation: true })}
                      onCopy={handleCopy}
                      onOpenQr={(record) => setQrModalState({ record, isNewCreation: false })}
                      onTestCode={handleLaunchRedirect}
                    />
                  </motion.div>
                )}

                {activeSection === AppSection.Analytics && (
                  <motion.div
                    key="section-analytics"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full"
                  >
                    <AnalyticsView
                      links={links}
                      selectedAlias={analyticsAlias}
                      onSelectAlias={setAnalyticsAlias}
                      onCopy={handleCopy}
                      onOpenQr={(record) => setQrModalState({ record, isNewCreation: false })}
                      onTestRedirect={handleLaunchRedirect}
                      onSimulateVisit={handleSimulateVisit}
                    />
                  </motion.div>
                )}

                {activeSection === AppSection.Manage && (
                  <motion.div
                    key="section-manage"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full"
                  >
                    <ManageView
                      links={links}
                      onCopy={handleCopy}
                      onOpenQr={(record) => setQrModalState({ record, isNewCreation: false })}
                      onViewStats={(alias) => {
                        setAnalyticsAlias(alias);
                        setActiveSection(AppSection.Analytics);
                      }}
                      onRequestDelete={setDeleteTarget}
                      onTestRedirect={handleLaunchRedirect}
                      onResetDemo={handleResetDemo}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </main>
          </motion.div>
        )}
      </AnimatePresence>

      {/* macOS Sheet Modals */}
      <QrSheetModal
        record={qrModalState.record}
        isNewCreation={qrModalState.isNewCreation}
        onClose={() => setQrModalState({ record: null, isNewCreation: false })}
        onCopy={handleCopy}
        onTestRedirect={handleLaunchRedirect}
      />

      <ConfirmDeleteModal
        record={deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />

      <TestCodeModal
        isOpen={testModalOpen}
        links={links}
        onClose={() => setTestModalOpen(false)}
        onLaunchCode={handleLaunchRedirect}
      />

      <ToastPill toast={toast} />
    </div>
  );
}
