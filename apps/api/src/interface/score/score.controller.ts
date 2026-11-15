import { Controller, Get, Inject, Query } from "@nestjs/common";
import type {
  ScoreHistoryQuery,
  ScoreHistoryResponse,
  ScoreQuery,
  ScoreResponse,
} from "@lifeos/contracts";
import { GetScore } from "../../application/score/get-score.js";
import { ListScoreHistory } from "../../application/score/list-score-history.js";
import {
  scoreHistoryQueryPipe,
  scoreQueryPipe,
} from "../validation/contract-pipes.js";
import { toScoreHistoryResponse, toScoreResponse } from "./score-response.js";

@Controller("score")
export class ScoreController {
  constructor(
    @Inject(GetScore) private readonly getScore: GetScore,
    @Inject(ListScoreHistory)
    private readonly listScoreHistory: ListScoreHistory,
  ) {}

  @Get()
  async get(@Query(scoreQueryPipe) query: ScoreQuery): Promise<ScoreResponse> {
    return toScoreResponse(await this.getScore.execute(query.date));
  }

  @Get("history")
  async history(
    @Query(scoreHistoryQueryPipe) query: ScoreHistoryQuery,
  ): Promise<ScoreHistoryResponse> {
    return toScoreHistoryResponse(
      await this.listScoreHistory.execute(query.from, query.to),
    );
  }
}
