import { createIconBaker } from './iconBake';

// Dev-only bake page: bakeItemIcons.mjs opens it in headless Chrome and calls window.bakeIcon(id, size).
const baker = createIconBaker();
(window as unknown as { bakeIcon: typeof baker.bake }).bakeIcon = baker.bake;
(window as unknown as { bakeReady: boolean }).bakeReady = true;
