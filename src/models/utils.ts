import saveKontingen from "@/models/kontingenModel";
import saveAthlete, { saveAthleteTeams } from "./athleteModel";
import saveEvents from "./eventsModel";
import saveSchedule from "./scheduleModel";

const formValidator = {
    saveKontingen,
    saveAthlete,
    saveAthleteTeams,
    saveEvents,
    saveSchedule,
}

export default formValidator;