window.syncInGamePlayerBody = syncInGamePlayerBody;

window.bootGameScene = async function bootGameScene(onStageProgress) {
    loadDiscoveredAnomalies();
    if (typeof updateAnomalyProgressUI === 'function') {
        try { updateAnomalyProgressUI(); } catch (e) {}
    }
    if (typeof onStageProgress === 'function') onStageProgress(0.25);
    await new Promise(resolve => requestAnimationFrame(resolve));
    init();
    if (typeof updateAnomalyProgressUI === 'function') {
        try { updateAnomalyProgressUI(); } catch (e) {}
    }
    if (typeof onStageProgress === 'function') onStageProgress(1);
};
