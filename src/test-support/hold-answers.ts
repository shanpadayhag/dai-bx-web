const holdAnswers = () => {
  let releaseAnswers: () => void = () => undefined;
  const answersReleased = new Promise<void>((resolveRelease) => {
    releaseAnswers = resolveRelease;
  });
  return { answersReleased, releaseAnswers };
};

export default holdAnswers;
