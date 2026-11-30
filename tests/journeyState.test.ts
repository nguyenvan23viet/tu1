import { describe, expect, it } from 'vitest';
import {
  ESOPHAGUS_MAX_SQUEEZES,
  EXPECTED_PATHWAY_ORDER,
  STOMACH_MAX_CHURNS,
  advanceIntestineStep,
  churnStomach,
  createJourneyState,
  createPathwayQuiz,
  getJourneyNarration,
  getPathwayHint,
  insertFoodIntoMouth,
  placePathwaySlot,
  resetJourney,
  returnPathwayCardToTray,
  selectPathwayCard,
  setOverallProgress,
  shufflePathwayOrder,
  squeezeEsophagus,
  validatePathwayQuiz,
} from '../src/digestive/journeyState';

describe('journeyState', () => {
  it('walks through mouth -> esophagus squeezes -> stomach churns -> intestines -> done', () => {
    let state = createJourneyState();
    expect(state.stage).toBe('idle');

    state = insertFoodIntoMouth(state);
    expect(state.stage).toBe('mouth');

    for (let i = 0; i < ESOPHAGUS_MAX_SQUEEZES; i++) {
      state = squeezeEsophagus(state);
    }
    expect(state.stage).toBe('stomach');
    expect(state.esophagusSqueezes).toBe(ESOPHAGUS_MAX_SQUEEZES);

    for (let i = 0; i < STOMACH_MAX_CHURNS; i++) {
      state = churnStomach(state);
    }
    expect(state.stage).toBe('small_intestine');

    state = advanceIntestineStep(state);
    expect(state.stage).toBe('large_intestine');

    state = advanceIntestineStep(state);
    expect(state.stage).toBe('rectum');

    state = advanceIntestineStep(state);
    expect(state.stage).toBe('done');
    expect(state.overallProgress).toBe(1);
    expect(getJourneyNarration(state).title).toContain('Hậu môn');

    state = resetJourney();
    expect(state.stage).toBe('idle');
    expect(state.overallProgress).toBe(0);
  });

  it('maps scrubbed progress 0..1 to matching digestive stages', () => {
    const s0 = setOverallProgress(createJourneyState(), 0.16);
    expect(s0.stage).toBe('esophagus');
    const s1 = setOverallProgress(createJourneyState(), 0.5);
    expect(s1.stage).toBe('small_intestine');
    const s2 = setOverallProgress(createJourneyState(), 0.8);
    expect(s2.stage).toBe('large_intestine');
  });

  it('never shuffles pathway quiz into pre-solved order and validates placements', () => {
    const order = shufflePathwayOrder(() => 0.9999);
    expect(order).not.toEqual(EXPECTED_PATHWAY_ORDER);
    expect(new Set(order).size).toBe(7);

    let quiz = createPathwayQuiz(() => 0.25);
    EXPECTED_PATHWAY_ORDER.forEach((id, idx) => {
      quiz = selectPathwayCard(quiz, id);
      quiz = placePathwaySlot(quiz, idx);
    });
    const res = validatePathwayQuiz(quiz);
    expect(res.isComplete).toBe(true);
    expect(res.allCorrect).toBe(true);

    // Return a card and check hint
    quiz = returnPathwayCardToTray(quiz, 'stomach');
    expect(validatePathwayQuiz(quiz).isComplete).toBe(false);
    expect(getPathwayHint(quiz)).toContain('3');
  });
});
