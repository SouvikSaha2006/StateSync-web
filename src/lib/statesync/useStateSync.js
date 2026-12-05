import { useEffect, useState, useCallback, useMemo } from "react";
import { getStateSyncEngine } from "./StateSyncEngine";

export function useStateSync(sessionId = "default-studio") {
  const engine = useMemo(() => getStateSyncEngine(sessionId), [sessionId]);
  const [engineView, setEngineView] = useState(() =>
    engine.getSnapshotForHook()
  );
  const [isReady, setIsReady] = useState(engine.initialized);

  useEffect(() => {
    let active = true;
    const unsubscribe = engine.subscribe((nextView) => {
      if (active) setEngineView(nextView);
    });

    engine.init().then(() => {
      if (active) {
        setIsReady(true);
        setEngineView(engine.getSnapshotForHook());
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [engine]);

  const updateState = useCallback(
    (partialOrUpdater, actionLabel) =>
      engine.updateState(partialOrUpdater, actionLabel),
    [engine]
  );

  const restoreSnapshot = useCallback(
    (snapshotId) => engine.restoreSnapshot(snapshotId),
    [engine]
  );

  const scrubToSnapshot = useCallback(
    (snapshotId) => engine.scrubToSnapshot(snapshotId),
    [engine]
  );

  const resolveConflict = useCallback(
    (choice) => engine.resolveConflict(choice),
    [engine]
  );

  const setSimulatedOffline = useCallback(
    (offline) => engine.setSimulatedOffline(offline),
    [engine]
  );

  const triggerHardCrash = useCallback(
    () => engine.triggerHardCrash(),
    [engine]
  );

  const injectConflict = useCallback(
    () => engine.injectConflict(),
    [engine]
  );

  const dismissBriefing = useCallback(
    () => engine.dismissBriefing(),
    [engine]
  );

  const generateHandoffToken = useCallback(
    () => engine.generateHandoffToken(),
    [engine]
  );

  const hydrateFromHandoff = useCallback(
    (token, encodedFallback) =>
      engine.hydrateFromHandoff(token, encodedFallback),
    [engine]
  );

  const setEncryptionEnabled = useCallback(
    (enabled) => engine.setEncryptionEnabled(enabled),
    [engine]
  );

  const exportStateBundle = useCallback(
    () => engine.exportStateBundle(),
    [engine]
  );

  const importStateBundle = useCallback(
    (bundle) => engine.importStateBundle(bundle),
    [engine]
  );

  const beamSession = useCallback(() => engine.beamSession(), [engine]);

  return {
    state: engineView.state,
    updateState,
    snapshots: engineView.snapshots,
    restoreSnapshot,
    scrubToSnapshot,
    conflict: engineView.conflict,
    resolveConflict,
    isOffline: engineView.isOffline,
    wsConnected: engineView.wsConnected,
    offlineQueueCount: engineView.offlineQueueCount || 0,
    encryptionEnabled: Boolean(engineView.encryptionEnabled),
    latestEncryptedDelta: engineView.latestEncryptedDelta || null,
    peers: engineView.peers || [],
    beamSession,
    setEncryptionEnabled,
    exportStateBundle,
    importStateBundle,
    setSimulatedOffline,
    triggerHardCrash,
    injectConflict,
    resumeBriefing: engineView.resumeBriefing,
    dismissBriefing,
    generateHandoffToken,
    hydrateFromHandoff,
    isReady,
  };
}
