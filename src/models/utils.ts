import saveKontingen from "@/models/kontingenModel";
import saveAthlete, { saveAthleteTeams } from "./athleteModel";
import saveEvents from "./eventsModel";

const formValidator = {
    saveKontingen,
    saveAthlete,
    saveAthleteTeams,
    saveEvents,
}

export default formValidator;