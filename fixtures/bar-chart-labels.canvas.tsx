import { BarChart, H1, Stack } from "cursor/canvas";

export default function BarChartLabels() {
  return (
    <Stack gap={12}>
      <H1>Bar chart labels</H1>
      <BarChart
        categories={["Короткая", "Подпись средней длины", "Жалобы 230-ФЗ"]}
        series={[
          { name: "Основная тема", data: [7.1, 7.1, 7.1], tone: "danger" },
          { name: "Вторая тема", data: [3.2, 3.2, 3.2], tone: "info" },
        ]}
        height={270}
        valueSuffix="%"
        showValues={false}
      />
    </Stack>
  );
}
