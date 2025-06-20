import saveKontingen from "@/models/kontingenModel";
import saveAthlete, { saveAthleteTeams } from "./athleteModel";

const formValidator = {
    saveKontingen,
    saveAthlete,
    saveAthleteTeams,
}

export default formValidator;