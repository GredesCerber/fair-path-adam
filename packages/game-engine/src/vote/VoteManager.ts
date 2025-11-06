import type { Vote } from '@fairpath/shared/types/entities';

export class VoteManager {
  private votes: Vote[];

  constructor(initialVotes: Vote[] = []) {
    this.votes = [...initialVotes];
  }

  submitVote(vote: Vote): Vote[] {
    this.votes = this.votes
      .filter((existing) => existing.voterId !== vote.voterId)
      .concat(vote);
    return this.votes;
  }

  clear(): void {
    this.votes = [];
  }

  getVotes(): Vote[] {
    return this.votes;
  }

  tally(): Record<string, number> {
    return this.votes.reduce<Record<string, number>>((acc, vote) => {
      acc[vote.choiceId] = (acc[vote.choiceId] || 0) + vote.weight;
      return acc;
    }, {});
  }
}
