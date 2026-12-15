import { StyleSheet } from 'react-native';
import { ui } from '../../../shared/styles/ui';

export const taskItemStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 12,
    marginBottom: 8,
    borderRadius: 12,
    backgroundColor: ui.card,
  },
  checkbox: {
    width: 24,
    height: 24,
    marginRight: 12,
    marginTop: 1,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: ui.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxDone: {
    borderColor: ui.accent,
    backgroundColor: ui.accent,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  priorityIcon: {
    marginRight: 8,
  },
  title: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: ui.text,
  },
  titleDone: {
    textDecorationLine: 'line-through',
    opacity: 0.6,
  },
  description: {
    fontSize: 12,
    lineHeight: 18,
    color: ui.textMuted,
    marginBottom: 8,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 4,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 10,
    color: ui.textMuted,
  },
  progress: {
    marginLeft: 'auto',
    fontSize: 10,
    fontWeight: '700',
    color: ui.text,
  },
});