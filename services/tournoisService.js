import axios from "axios";
axios.defaults.withCredentials = true;
const baseUrl = "https://clashofleagues.fr/api/tournois"

export const getTournaments = async () => {
    try {
        const response = await axios.get(`${baseUrl}/findAll`);

        return response.data.Tournois;
    } catch (error) {
        console.error("Erreur lors de la récupération des tournois :", error);
        throw error;
    }
};

export const findTournoisById = async (id) => {

    try {
        const response = await axios.get(
            `${baseUrl}/${id}`
        );

        return response;
    } catch (error) {
        console.error("Erreur lors de la récupération du tournois :", error);
        throw error;
    }
}

export const createTournois = async (data) => {
    // data = {nom : "nom", date : "YYYY-MM-DD", lieu : "lieu" }

    try {
        const response = await axios.post(
            `${baseUrl}/create`,
            data,
        );

        return response;
    } catch (error) {
        console.error("Erreur lors de la creation du tournois :", error);
        throw error;
    }
}

export const startTournois = async (Tournois_id) => {
    try {
        const response = await axios.post(`${baseUrl}/start`, { Tournois_id });
        return response;
    } catch (error) {
        console.error("Erreur lors du lancement du tournois :", error);
        throw error;
    }
};

export const deleteTournois = async (id) => {
    try {
        const response = await axios.delete(`${baseUrl}/delete/${id}`);
        return response;
    } catch (error) {
        console.error("Erreur lors de la suppression du tournois :", error);
        throw error;
    }
};

export const updateTournois = async (data) => {
    try {
        const response = await axios.put(`${baseUrl}/update`, data);
        return response;
    } catch (error) {
        console.error("Erreur lors de la modification du tournois :", error);
        throw error;
    }
};

export const addEquipeToTournois = async (data) => {
    try {
        const response = await axios.post(`${baseUrl}/addEquipe`, data);
        return response.data;
    } catch (error) {
        console.error("Erreur lors de l'ajout de l'équipe au tournois :", error);
        throw error;
    }
};