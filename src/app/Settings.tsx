import {
  Moon,
  Sun,
  Volume2,
  VolumeX,
  SlidersHorizontal,
  Sparkles,
  Activity,
  Monitor,
  RotateCcw,
} from "lucide-react";
import { useText } from "./model";
import { usePrefs, qualities, restorePrefs, setEffects } from "./preferences";
import { useMedia } from "./useMedia";
import { tone } from "./sound";
import { LiquidKey } from "./LiquidKey";

export function Settings() {
  const { night, sound, quality, effects, lastEffects } = usePrefs();
  const t = useText(),
    set = usePrefs.setState;
  const reduced = useMedia("(prefers-reduced-motion: reduce)");
  return (
    <section className="atmoSettings">
      <div className="moodPreview" aria-hidden>
        <div />
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
      <button
        className="soundSwitch"
        role="switch"
        aria-checked={night}
        onClick={() => set({ night: !night })}
      >
        {night ? <Moon /> : <Sun />}
        {t("Ночной режим|Нічний режим")}
        <i />
      </button>
      <button
        className="soundSwitch"
        role="switch"
        aria-checked={!!effects && !reduced}
        disabled={reduced}
        onClick={() => setEffects(effects ? 0 : lastEffects)}
      >
        <Activity />
        {t("Анимации|Анімації")}
        <i />
      </button>
      <button
        className="soundSwitch"
        role="switch"
        aria-checked={sound}
        onClick={() => {
          set({ sound: !sound });
          if (!sound) tone();
        }}
      >
        {sound ? <Volume2 /> : <VolumeX />}
        {t("Звуки нейронов|Звуки нейронів")}
        <i />
      </button>
      <fieldset>
        <legend>
          <Monitor />
          {t("Качество графики|Якість графіки")}
        </legend>
        <div className="qualityOptions">
          {qualities.map((q, i) => (
            <LiquidKey
              key={q}
              aria-pressed={quality === q}
              onClick={() => set({ quality: q })}
            >
              {t(["Экономно|Ощадно", "Баланс", "Высокое|Висока"][i])}
            </LiquidKey>
          ))}
        </div>
      </fieldset>
      <label htmlFor="intensity">
        <Sparkles />
        {t("Интенсивность эффектов|Інтенсивність ефектів")}
        <output>{effects}%</output>
      </label>
      <input
        id="intensity"
        type="range"
        min={0}
        max={100}
        step={5}
        value={effects}
        onChange={(e) => setEffects(e.target.valueAsNumber)}
      />
      <p>
        {reduced
          ? t(
              "Система ограничивает движение. Автоматические перелёты отключены.|Система обмежує рух. Автоматичні перельоти вимкнено.",
            )
          : t(
              "Ползунок меняет силу свечения, реакцию снега и движение камеры.|Повзунок змінює силу світіння, реакцію снігу та рух камери.",
            )}
      </p>
      <div className="restorePrefs">
        <SlidersHorizontal />
        {t("Сохранено на устройстве|Збережено на пристрої")}
        <LiquidKey onClick={restorePrefs}>
          <RotateCcw />
          {t("Сбросить|Скинути")}
        </LiquidKey>
      </div>
    </section>
  );
}
