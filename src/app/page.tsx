"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type ChecklistItem = {
  id: string;
  label: string;
};

type ChecklistSection = {
  id: string;
  title: string;
  items: ChecklistItem[];
};

const checklistSections: ChecklistSection[] = [
  {
    id: "general",
    title: "Общее",
    items: [
      {
        id: "general-1",
        label:
          "Просмотреть ещё раз ТЗ: выполняются ли все стори, описанные в задаче, и сверить макеты",
      },
      { id: "general-2", label: "Нет лишних элементов и скрытых слоёв" },
      { id: "general-3", label: "Пустые экраны" },
      { id: "general-4", label: "Дефолтное состояние" },
      { id: "general-5", label: "Ошибки, успех и подсказки" },
      { id: "general-6", label: "Адаптив" },
      { id: "general-7", label: "Показаны обязательные поля формы" },
      { id: "general-8", label: "Заполненная форма с реальными данными" },
      { id: "general-9", label: "Корнер-кейсы (если нужны)" },
      { id: "general-10", label: "Слой загрузки (если нужен)" },
    ],
  },
  {
    id: "sections",
    title: "Секции",
    items: [
      { id: "sections-1", label: "Корректные названия и цвета секций" },
      {
        id: "sections-2",
        label: "Порядок расположения скринов внутри блоков, отступы между фреймами",
      },
    ],
  },
  {
    id: "frames",
    title: "Фреймы",
    items: [
      { id: "frames-1", label: "Время применены верно" },
      {
        id: "frames-2",
        label: "Слои: группировка, использование Auto Layout, наименования",
      },
      { id: "frames-3", label: "Отступы" },
      {
        id: "frames-4",
        label: "Есть все компоненты (внешний вид при минимальном и максимальном количестве данных)",
      },
      { id: "frames-5", label: "Экраны собраны на компонентах дизайн-системы" },
      { id: "frames-6", label: "Использованы цвета из палитры из ДС" },
      { id: "frames-7", label: "Использованы тени из ДС (если есть)" },
      { id: "frames-8", label: "Текст соответствует Tone of Voice (на будущее)" },
      {
        id: "frames-9",
        label: "Иконки из ДС (если нету иконки в дс то добавить ее в файл ДС)",
      },
      { id: "frames-10", label: "Консистентная графика" },
      { id: "frames-11", label: "Везде только целые значения рх, без дробей" },
      { id: "frames-12", label: "Тексты в интерфейсе реальные, релевантные нашему проекту" },
    ],
  },
  {
    id: "after-review",
    title: "После ревью",
    items: [
      { id: "review-1", label: "Все ссылки аннотаций работают корректно" },
      { id: "review-2", label: "Все действия, логика и переходы описаны аннотациями" },
    ],
  },
];

const DEFAULT_CHECKED: Record<string, boolean> = {};

const ALL_ITEMS = checklistSections.flatMap((section) => section.items);
const TOTAL_COUNT = ALL_ITEMS.length;

/** v2: сброс прежних «выбранных по умолчанию» и чистый дефолт без галочек */
const STORAGE_KEY = "designhelper_checked_v2";

/** Галочка из макета: 16×16 внутри чекбокса 20×20 */
const TICK_ICON_SRC = "/images/tick-01-stroke-rounded.svg";

/** Разделитель между секциями: сегменты 8×1px, зазор 8px, скругление (как капсулы). */
function SectionDashDivider() {
  const count = 40;
  return (
    <div className="my-[24px] flex w-full justify-center overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-hidden>
      <div className="flex w-max gap-[8px]">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="h-px w-[8px] shrink-0 rounded-full bg-[#e5e7eb]" />
        ))}
      </div>
    </div>
  );
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;

    const onChange = () => setReduced(mq.matches);
    onChange();

    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);

    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
    };
  }, []);

  return reduced;
}

function AnimatedInteger({ value, durationMs = 420 }: { value: number; durationMs?: number }) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const target = Number.isFinite(value) ? Math.round(value) : 0;

  const [display, setDisplay] = useState(target);
  const displayRef = useRef(display);

  useEffect(() => {
    if (prefersReducedMotion) return;

    const from = displayRef.current;
    const to = target;
    if (from === to) return;

    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(from + (to - from) * eased);
      setDisplay(next);
      displayRef.current = next;

      if (t < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, prefersReducedMotion]);

  return <>{prefersReducedMotion ? target : display}</>;
}

export default function Home() {
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") return DEFAULT_CHECKED;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_CHECKED;

      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (!parsed || typeof parsed !== "object") return DEFAULT_CHECKED;

      // Если в localStorage есть данные (в т.ч. пустой объект после Reset) —
      // считаем отсутствующие ключи как `false`.
      const next: Record<string, boolean> = {};
      for (const item of ALL_ITEMS) {
        const v = (parsed as Record<string, unknown>)[item.id];
        next[item.id] = typeof v === "boolean" ? v : false;
      }
      return next;
    } catch {
      return DEFAULT_CHECKED;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checked));
    } catch {
      // ignore
    }
  }, [checked]);

  const doneCount = ALL_ITEMS.reduce((acc, item) => acc + (checked[item.id] ? 1 : 0), 0);

  const sectionStats = useMemo(() => {
    return checklistSections.map((section) => {
      const total = section.items.length;
      const done = section.items.reduce((acc, item) => acc + (checked[item.id] ? 1 : 0), 0);
      return { id: section.id, title: section.title, done, total };
    });
  }, [checked]);

  const statById = useMemo(() => {
    const map = new Map<string, { done: number; total: number }>();
    for (const s of sectionStats) map.set(s.id, { done: s.done, total: s.total });
    return map;
  }, [sectionStats]);

  const handleToggle = (id: string, value: boolean) => {
    setChecked((prev) => ({ ...prev, [id]: value }));
  };

  const resetDisabled = doneCount === 0;

  return (
    <main className="min-h-screen bg-background px-4 py-10 text-foreground lg:px-8">
      {/* Мобильный / планшет: боковые 16px (px-4); от lg — 32px (px-8) */}
      <div className="mx-auto w-full max-w-[704px]">
        <header className="px-4 lg:px-8">
          <div className="mx-auto w-full max-w-[640px]">
            <h1 className="text-[32px] font-semibold leading-[48px] text-[#030712]">
              Чеклист дизайнера
            </h1>
            <p className="mt-1 text-[16px] leading-[24px] text-[#4b5563]">
              Чек-лист для самопроверки макетов в Figma при сдаче готовой задачи
            </p>
          </div>
        </header>

        {/* Серый блок: внутри 16px до lg, дальше 32px */}
        <div className="mt-[24px] w-full max-w-[704px] rounded-[16px] bg-[#f3f4f6] px-4 py-[24px] lg:px-8">
          <div className="w-full">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-[4px] text-[18px] leading-[28px] not-italic">
                <span className="font-medium text-[#030712]">Выполнено</span>
                <span className="font-medium text-[14px] text-[#9ca3af]">
                  <AnimatedInteger value={doneCount} />/{TOTAL_COUNT}
                </span>
              </div>

              <button
                type="button"
                className="cursor-pointer rounded-[8px] bg-white px-[8px] py-[4px] text-[14px] font-medium text-[#030712] transition-opacity hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                disabled={resetDisabled}
                onClick={() => setChecked({})}
              >
                Сбросить
              </button>
            </div>

            <div className="mt-[16px] flex gap-[8px] items-start">
              {checklistSections.map((section) => {
                const s = statById.get(section.id);
                if (!s) return null;
                const segmentDonePct = s.total === 0 ? 0 : (s.done / s.total) * 100;

                return (
                  <div key={section.id} className="group relative flex-1 min-w-0">
                    <div className="h-[8px] rounded-[10px] bg-[#d1d5db] overflow-hidden">
                      <div
                        className="h-[8px] rounded-[10px] bg-[#030712] transition-[width] duration-500 ease-out"
                        style={{ width: `${segmentDonePct}%` }}
                      />
                    </div>

                    <div
                      className="pointer-events-none absolute left-1/2 top-[-38px] z-10 -translate-x-1/2 opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0"
                      role="tooltip"
                    >
                      <div className="rounded-[8px] bg-[#030712] px-[10px] py-[6px] text-white text-[12px] whitespace-nowrap">
                        {section.title} {s.done}/{s.total}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <section className="px-4 lg:px-8">
          <div className="mx-auto w-full max-w-[640px]">
          {checklistSections.map((section, sectionIndex) => {
            const sStat = statById.get(section.id);
            if (!sStat) return null;

            const isAfterFirst = sectionIndex > 0;
            return (
              <div key={section.id}>
                {isAfterFirst ? <SectionDashDivider /> : null}

                <div className="mt-[24px]">
                  <div className="flex items-center justify-between">
                    <div className="flex gap-[8px] items-center leading-[28px] whitespace-nowrap">
                      <p className="font-semibold text-[#030712] text-[18px]">{section.title}</p>
                      <p className="font-medium text-[#9ca3af] text-[14px]">
                        <AnimatedInteger value={sStat.done} />/{sStat.total}
                      </p>
                    </div>
                  </div>

                  <div className="mt-[16px] flex flex-col gap-4">
                    {section.items.map((item) => {
                      const isDone = !!checked[item.id];
                      return (
                        <label
                          key={item.id}
                          className="flex cursor-pointer gap-2 items-start text-left outline-none focus-within:outline-none focus-visible:outline-none"
                        >
                          <input
                            type="checkbox"
                            className="sr-only outline-none focus:outline-none"
                            checked={isDone}
                            onChange={(e) => handleToggle(item.id, e.target.checked)}
                          />

                          <span
                            className="flex size-[20px] shrink-0 items-center justify-center rounded-[4px]"
                            style={{
                              background: isDone ? "#2fcc71" : "#e5e7eb",
                            }}
                          >
                            {isDone ? (
                              <img
                                src={TICK_ICON_SRC}
                                alt=""
                                width={16}
                                height={16}
                                className="size-4 shrink-0 object-contain"
                                decoding="async"
                              />
                            ) : null}
                          </span>

                          <span
                            className={[
                              "relative flex-1 font-normal leading-[20px] text-[14px]",
                              isDone ? "text-[#9ca3af] line-through" : "text-[#030712]",
                            ].join(" ")}
                          >
                            {item.label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
          </div>
        </section>
      </div>
    </main>
  );
}
