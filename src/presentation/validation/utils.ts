import saveKontingen from "@/presentation/validation/contingentModel";
import saveAthlete, { saveAthleteTeams } from "@/presentation/validation/athleteModel";
import saveEvents from "@/presentation/validation/eventsModel";
import saveSchedule from "@/presentation/validation/scheduleModel";

const formValidator = {
    saveKontingen,
    saveAthlete,
    saveAthleteTeams,
    saveEvents,
    saveSchedule,
}

export default formValidator;