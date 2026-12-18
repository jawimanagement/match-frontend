import type { Request, Response } from "express";
import { sendResponse } from "../response";
import type { SaveMedalRulesParams } from "../../../application/contracts/medalRules";
import type { MedalRulesService } from "../../../application/services/medalRules.service";
import { asyncHandler } from "../async-handler";
import { getActor } from "../authenticated-request";
export function createMedalRulesController(
  medalRulesService: MedalRulesService,
) {
  const save = asyncHandler(async (req: Request, res: Response) => {
    const request = req.body as SaveMedalRulesParams;
    const response = await medalRulesService.save(request, getActor(req));
    return sendResponse(res, response, "Success");
  });
  const info = asyncHandler(async (req: Request, res: Response) => {
    const {
      id,
    }: {
      id: string;
    } = req.body;
    const response = await medalRulesService.info(id);
    return sendResponse(res, response, "Data Loaded");
  });
  const medalRulesController = {
    save,
    info,
  };
  return medalRulesController;
}
