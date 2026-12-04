import React, { useState } from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../../app/store';
import { generatePlanRequest } from '../slice';
import { AIPromptModal } from './AIPromptModal';
import { Button } from '../../../shared/ui/button';
import { ui } from '../../../shared/styles/ui';
import { useFakeProgress } from './useFakeProgress';

interface AIPlanButtonProps {
  goalId: number;
  style?: ViewStyle;
}

export const AIPlanButton = ({ goalId, style }: AIPlanButtonProps) => {
  const dispatch = useDispatch();
  const [modalVisible, setModalVisible] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');

  const isLoading = useSelector((state: RootState) => state.ai.isLoading);
  const error = useSelector((state: RootState) => state.ai.error);

  // Заглушка прогресса: бэкенд о ходе работы ИИ ничего не сообщает
  const { progress, visible: progressVisible } = useFakeProgress(isLoading, !!error);

  React.useEffect(() => {
    if (error) {
      setToastMessage(error);
      setToastVisible(true);
    }
  }, [error]);

  const handleSubmitPrompt = (prompt: string) => {
    dispatch(generatePlanRequest({ goalId, prompt }));
    setModalVisible(false);
  };

  return (
    <>
      <View style={styles.wrapper}>
        <Button
          title="AI план"
          variant="secondary"
          onPress={() => setModalVisible(true)}
          loading={isLoading}
          style={style}
        />

        {progressVisible && (
          <View style={styles.progressRow}>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.percent}>{progress}%</Text>
          </View>
        )}
      </View>

      <AIPromptModal
        visible={modalVisible}
        isLoading={isLoading}
        onSubmit={handleSubmitPrompt}
        onClose={() => setModalVisible(false)}
      />

      {/* Toast временно уберём для теста */}
      {/* <Toast
        isVisible={toastVisible}
        message={toastMessage}
        type="error"
        onHide={() => setToastVisible(false)}
      /> */}
    </>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    minWidth: 96,
    alignItems: 'stretch',
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 8,
  },
  track: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
    backgroundColor: ui.border,
  },
  fill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: ui.text,
  },
  percent: {
    minWidth: 28,
    textAlign: 'right',
    fontSize: 10,
    fontWeight: '700',
    color: ui.text,
  },
});