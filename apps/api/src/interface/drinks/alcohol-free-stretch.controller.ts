import { Controller, Get, Inject } from "@nestjs/common";
import type { AlcoholFreeStretchResponse } from "@lifeos/contracts";
import { GetAlcoholFreeStretch } from "../../application/drinks/get-alcohol-free-stretch.js";
import { toAlcoholFreeStretchResponse } from "./alcohol-free-stretch-response.js";

@Controller("alcohol-free-stretch")
export class AlcoholFreeStretchController {
  constructor(
    @Inject(GetAlcoholFreeStretch)
    private readonly getAlcoholFreeStretch: GetAlcoholFreeStretch,
  ) {}

  @Get()
  async get(): Promise<AlcoholFreeStretchResponse> {
    return toAlcoholFreeStretchResponse(
      await this.getAlcoholFreeStretch.execute(),
    );
  }
}
