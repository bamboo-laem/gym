import { saveSettings, useSettings } from '../../app/useSettings';
import { Choices } from '../../components/Choices';
import { Sheet } from '../../components/Sheet';
import type { TextSize } from '../../data/settingsStore';

export const TEXT_SIZES: Record<TextSize, string> = { small: 'Normal', medium: 'Larger', large: 'Largest' };

export function TextSizeSheet({ onClose }: { onClose: () => void }) {
  const { textSize } = useSettings();
  return (
    <Sheet title="Text size" onClose={onClose} short>
      <Choices label="How big should the text be?" value={textSize} onChange={(size) => saveSettings({ textSize: size })}
        options={(['small', 'medium', 'large'] as const).map((size) => [size, TEXT_SIZES[size]] as const)} />
    </Sheet>
  );
}
