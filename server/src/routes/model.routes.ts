import { Router, Request, Response } from 'express';
import { adminMiddleware } from '../middleware/admin.middleware';

const router = Router();

router.use(adminMiddleware);

interface ModelVersion {
  ver: string;
  date: string;
  acc: number;
  prec: number;
  recall: number;
  f1: number;
}

interface Model {
  id: string;
  name: string;
  version: string;
  accuracy: number;
  lastTrained: string;
  active: boolean;
  versions: ModelVersion[];
}

const models: Model[] = [
  {
    id: 'm1',
    name: 'Sunny Model',
    version: 'v3.2.1',
    accuracy: 99.2,
    lastTrained: 'Mar 10, 2026',
    active: true,
    versions: [
      { ver: 'v3.2.1', date: 'Mar 10, 2026', acc: 99.2, prec: 98.8, recall: 97.5, f1: 98.1 },
      { ver: 'v3.1.0', date: 'Feb 28, 2026', acc: 98.7, prec: 97.9, recall: 96.8, f1: 97.3 },
    ],
  },
  {
    id: 'm2',
    name: 'Abhishekh Amount',
    version: 'v2.4.0',
    accuracy: 98.5,
    lastTrained: 'Mar 8, 2026',
    active: false,
    versions: [
      { ver: 'v2.4.0', date: 'Mar 8, 2026', acc: 98.5, prec: 97.2, recall: 96.0, f1: 96.6 },
    ],
  },
  {
    id: 'm3',
    name: 'Abhishekh Ratio',
    version: 'v1.8.3',
    accuracy: 97.8,
    lastTrained: 'Mar 5, 2026',
    active: false,
    versions: [
      { ver: 'v1.8.3', date: 'Mar 5, 2026', acc: 97.8, prec: 96.5, recall: 95.2, f1: 95.8 },
    ],
  },
];

router.get('/', (_req: Request, res: Response): void => {
  const safe = models.map(m => ({
    ...m,
    versions: m.versions.map(v => ({ ...v })),
  }));
  res.json(safe);
});

router.get('/:id', (req: Request, res: Response): void => {
  const model = models.find(m => m.id === req.params.id);
  if (!model) {
    res.status(404).json({ message: 'Model not found' });
    return;
  }
  res.json(model);
});

router.post('/switch/:id', (req: Request, res: Response): void => {
  const model = models.find(m => m.id === req.params.id);
  if (!model) {
    res.status(404).json({ message: 'Model not found' });
    return;
  }
  models.forEach(m => { m.active = false; });
  model.active = true;
  res.json({ success: true, model: { id: model.id, name: model.name, version: model.version } });
});

router.post('/retrain', (req: Request, res: Response): void => {
  const { modelId, versionName, ratio } = req.body as {
    modelId?: string;
    versionName?: string;
    ratio?: number;
  };
  const target = modelId ? models.find(m => m.id === modelId) : models.find(m => m.active);
  if (!target) {
    res.status(404).json({ message: 'Model not found' });
    return;
  }
  const newVersion: ModelVersion = {
    ver: versionName || `v${Date.now()}`,
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    acc: +(90 + Math.random() * 9).toFixed(1),
    prec: +(89 + Math.random() * 10).toFixed(1),
    recall: +(88 + Math.random() * 10).toFixed(1),
    f1: +(88 + Math.random() * 10).toFixed(1),
  };
  target.versions.unshift(newVersion);
  target.version = newVersion.ver;
  target.accuracy = newVersion.acc;
  target.lastTrained = newVersion.date;
  res.json({ success: true, model: target, newVersion });
});

export default router;
