type Finding = { path: string; line: number; body: string };

// The end of the verdict: how many findings are inline comments, and in full
// the ones that cannot be, because their line is outside the diff.
export const verdictTail = (
  inlineCount: number,
  outsideDiff: readonly Finding[]
): string => {
  const outside = outsideDiff.map(
    ({ path, line, body }) => `### \`${path}:${line}\`\n\n${body}`
  );
  return [
    "",
    "",
    `**Left as inline comments:** ${inlineCount}`,
    ...(outside.length > 0 ? ["## Left, outside the diff", ...outside] : []),
    "",
  ].join("\n\n");
};
