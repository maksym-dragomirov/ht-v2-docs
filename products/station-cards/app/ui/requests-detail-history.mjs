const LABELS = {
  __proto__: null,
  current: 'Current (paper in place)',
  needs_update: 'Board changed, STOP card hangs',
  needs_replacement: 'New revision, paper waiting to be replaced'
};

export const eventLabel = status => LABELS[status];
