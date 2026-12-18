/** Context-menu options for an inventory item: primary action first, Cancel last. */
export interface ItemMenuOption {
  label: string;
  onSelect: () => void;
  /** Unmet requirement text: the entry is shown greyed with this reason. */
  locked?: string;
}

export interface ItemMenuActions {
  /** Present only while "Use" is available. */
  use?: () => void;
  drop: () => void;
  examine: () => void;
  /** Light the logs (store action); only offered for lightable logs. */
  light?: () => void;
  /** Item-specific actions from features (e.g. Bury); listed first, ahead of Use. */
  extra?: ItemMenuOption[];
}

export function itemMenuOptions(a: ItemMenuActions, lightable: boolean): ItemMenuOption[] {
  return [
    ...(a.extra ?? []),
    ...(lightable && a.light ? [{ label: 'Light', onSelect: a.light }] : []),
    ...(a.use ? [{ label: 'Use', onSelect: a.use }] : []),
    { label: 'Drop', onSelect: a.drop },
    { label: 'Examine', onSelect: a.examine },
    { label: 'Cancel', onSelect: () => undefined },
  ];
}
