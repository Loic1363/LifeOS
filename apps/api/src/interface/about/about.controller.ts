import { Controller, Get, Header, Inject } from "@nestjs/common";
import type { AboutResponse } from "@lifeos/contracts";
import { GetAbout } from "../../application/about/get-about.js";
import { toAboutResponse } from "./about-response.js";

@Controller("about")
export class AboutController {
  constructor(@Inject(GetAbout) private readonly getAbout: GetAbout) {}

  @Get()
  @Header("Cache-Control", "no-store")
  async about(): Promise<AboutResponse> {
    return toAboutResponse(await this.getAbout.execute());
  }
}
