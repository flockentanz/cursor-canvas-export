import { H1, LineChart, Stack, Text } from "cursor/canvas";

export default function InteractiveLineChart() {
  return (
    <Stack gap={12}>
      <H1>Total RC при ключевых бюджетах</H1>
      <LineChart
        categories={["80%", "100%", "120%", "140%"]}
        series={[
          { name: "In-sample, % B10", data: [100.4, 112.9, 125.4, 133.6], tone: "success" },
          { name: "LODO, % B10", data: [100.1, 113.0, 124.5, 133.3], tone: "info" },
          { name: "Bootstrap 95% low", data: [97.2, 108.8, 118.3, 125.1], tone: "neutral" },
          { name: "Bootstrap 95% high", data: [105.0, 119.4, 135.5, 144.5] },
        ]}
        height={320}
        valueSuffix="%"
        beginAtZero={false}
        yMin={95}
        yMax={160}
        referenceLines={[{ value: 120, label: "Контрольный уровень", tone: "info" }]}
      />
      <Text tone="secondary">
        Наведите указатель на любую категорию, чтобы увидеть значения всех серий.
      </Text>
    </Stack>
  );
}
