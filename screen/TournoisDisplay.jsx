import { useEffect, useState } from "react"
import { View, Text, Pressable, StyleSheet, ScrollView, Alert } from "react-native"
import { useRoute } from "@react-navigation/native"
import { findTournoisById, startTournois, updateTournois, deleteTournois, addEquipeToTournois } from '../services/tournoisService'
import { findAllEquipe } from '../services/equipeService'
import { getUser } from '../services/authService'
import { Modal } from "react-native-web"

function TournoisDisplay({ route, navigation }) {
    const tournament = route?.params?.tournament;

    const [tab, setTab] = useState("bracket");
    const [user, setUser] = useState("bracket");
    const [equipesData, setEquipesData] = useState([]);
    const [equipesMap, setEquipesMap] = useState([]);
    const [showAddModal, setShowAddModal] = useState(false);
    const [selectedEquipeId, setSelectedEquipeId] = useState(null);
    const [loadingAdd, setLoadingAdd] = useState(false);
    const [participantes, setParticipantes] = useState([]);
    const [matches, setMatches] = useState([]);

    const load = async () => {
        try {
            const [u, e, t] = await Promise.all([
                getUser(),
                findAllEquipe(),
                findTournoisById(tournament?.id)
            ]);

            setUser(u?.user?.[0] || null);

            setEquipesData(e?.equipes || []);
            setEquipesMap(Object.fromEntries((e?.equipes || []).map(eq => [eq?.id, eq])));
            setMatches(t?.data.Matchs)
            setParticipantes(t?.data?.Equipes_Participantes || []);
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        load()
        console.log(matches)
    }, [tournament])

    const isOwner = user?.id === tournament?.Organisateurs[0]?.id;

    const getRoundName = (round, maxTour) => {
        const diff = maxTour - round;

        if (diff === 0) return "Finale";
        if (diff === 1) return "Demi-finale";
        if (diff === 2) return "Quart de finale";
        if (diff === 3) return "Huitième de finale";

        return `Tour ${round}`;
    };
    const maxTour = matches.length ? Math.max(...matches.map(m => m.tour)) : 0;

    const canStartTournament = () => {
        const count = equipesData?.length || 0;

        if (count < 2) return { ok: false, reason: "not_enough" };

        const isPowerOfTwo = (n) => (n & (n - 1)) === 0;

        if (!isPowerOfTwo(count)) return { ok: false, reason: "invalid_format" };

        return { ok: true };
    };

    const handleStartTournament = async () => {
        console.log("?")
        try {
            await startTournois(tournament.id);
            load();
        } catch (e) {
            console.error(e);
        }
    };

    const handleAdd = async () => {
        if (!selectedEquipeId) return;

        setLoadingAdd(true);

        try {
            await addEquipeToTournois({
                Tournois_id: tournament.id,
                Equipe_id: Number(selectedEquipeId)
            });

            setSelectedEquipeId(null);
            setShowAddModal(false);
            load();

        } catch (err) {
            console.log("ADD ERROR:", err);
        } finally {
            setLoadingAdd(false);
        }
    };

    const handleDelete = () => {
        Alert.alert(
            "Supprimer le tournoi",
            "Cette action est irréversible.",
            [
                { text: "Annuler", style: "cancel" },
                {
                    text: "Supprimer",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await deleteTournois(tournament.id);
                            navigation.navigate("Tournois"); // retour liste
                        } catch (e) {
                            console.log(e);
                        }
                    },
                },
            ]
        );
    };

    const renderBracket = () => {
        const status = canStartTournament();
        return (
            <View>
                {matches.length !== 0 ?
                    <View style={{ marginTop: 20 }}>
                        {matches?.map((m, i) => {
                            const equipe1 = equipesMap?.[Number(m.Equipe1_id)];
                            const equipe2 = equipesMap?.[Number(m.Equipe2_id)];

                            const isEquipe1Empty = !equipe1 || !equipe1.nom;
                            const isEquipe2Empty = !equipe2 || !equipe2.nom;

                            const isMatchIncomplete = isEquipe1Empty || isEquipe2Empty;

                            return (
                                <Pressable
                                    key={i}
                                    onPress={() =>
                                        navigation?.navigate?.("MatchDisplay", { id: m.id })
                                    }
                                    style={[
                                        styles.matchCard,
                                        isMatchIncomplete && styles.matchCardEmpty
                                    ]}
                                >
                                    <Text style={styles.matchText}>
                                        {getRoundName(m.tour, maxTour)}
                                    </Text>

                                    <Text style={styles.matchText}>
                                        <Text
                                            style={isEquipe1Empty && styles.teamEmpty}
                                        >
                                            {isEquipe1Empty
                                                ? "À déterminer"
                                                : equipe1.nom}
                                        </Text>

                                        {"  vs  "}

                                        <Text
                                            style={isEquipe2Empty && styles.teamEmpty}
                                        >
                                            {isEquipe2Empty
                                                ? "À déterminer"
                                                : equipe2.nom}
                                        </Text>
                                    </Text>

                                    <Text style={styles.score}>{m.score}</Text>

                                    <Text style={styles.subText}>
                                        {m.date_heure}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>
                    :
                    <View style={{
                        flex: 1,
                        justifyContent: "center",
                        alignItems: "center",
                        marginTop: 80
                    }}>
                        {status.reason === "not_enough" && (
                            <Text style={{ fontSize: 16, marginBottom: 10 }}>
                                Pas assez d'équipes pour lancer le tournoi
                            </Text>
                        )}

                        {status.reason === "invalid_format" && (
                            <Text style={{ fontSize: 16, marginBottom: 10 }}>
                                Nombre d'équipes invalide.
                                {"\n"}Ajoute des équipes (2, 4, 8, 16...)
                            </Text>
                        )}

                        {status.ok && isOwner && (
                            <>
                                <Text style={{ fontSize: 16, marginBottom: 10, color: "white" }}>
                                    Le tournoi peut être lancé
                                </Text>

                                <Pressable
                                    onPress={handleStartTournament}
                                    style={{
                                        backgroundColor: "#00aa55",
                                        padding: 12,
                                        borderRadius: 8
                                    }}
                                >
                                    <Text style={{ color: "white", fontWeight: "bold" }}>
                                        Lancer le tournoi
                                    </Text>
                                </Pressable>
                            </>
                        )}
                    </View>
                }
            </View>
        );
    };

    const renderTeams = () => {
        const teamIds = new Set();

        matches.forEach((m) => {
            teamIds.add(m.Equipe1_id);
            teamIds.add(m.Equipe2_id);
        });

        return (
            <View style={{ marginTop: 20 }}>
                {isOwner && matches.length === 0 && (
                    <Pressable
                        onPress={() => setShowAddModal(true)}
                        style={{
                            backgroundColor: "#0055aa",
                            padding: 12,
                            borderRadius: 8,
                            marginBottom: 15,
                            alignSelf: "center"
                        }}
                    >
                        <Text style={{ color: "white", fontWeight: "bold" }}>
                            + Ajouter une équipe
                        </Text>
                    </Pressable>
                )}
                {participantes.map((team) => {
                    const equipe = equipesMap[team.id];

                    return (
                        <View key={team.id} style={styles.teamCard}>
                            <Text style={styles.teamText}>
                                {equipe?.nom ?? team.nom}
                            </Text>
                        </View>
                    );
                })}
            </View>
        );
    };

    const existingTeamIds = new Set(
        participantes.map(e => e.id)
    );

    const availableTeams = (Array.isArray(equipesData) ? equipesData : [])
        .filter(eq => !existingTeamIds.has(eq.id));

    return (
        <ScrollView style={styles.container}>
            {/* HEADER TOURNOI */}
            <View style={styles.headerCard}>
                <View style={{ flex: 1 }}>
                    <Text style={styles.title}>{tournament?.nom}</Text>
                    <Text style={styles.subtitle}>{tournament?.lieu}</Text>
                    <Text style={styles.subtitle}>
                        {new Date(tournament?.date).toLocaleDateString()}
                    </Text>
                </View>

                {isOwner && (
                    <Pressable onPress={handleDelete} style={styles.deleteBtn}>
                        <Text style={{ color: "white", fontWeight: "bold" }}>🗑</Text>
                    </Pressable>
                )}
            </View>

            {/* SWITCH */}
            <View style={styles.switchContainer}>
                <Pressable
                    style={[styles.switchBtn, tab === "bracket" && styles.activeBtn]}
                    onPress={() => setTab("bracket")}
                >
                    <Text style={styles.switchText}>Bracket</Text>
                </Pressable>

                <Pressable
                    style={[styles.switchBtn, tab === "teams" && styles.activeBtn]}
                    onPress={() => setTab("teams")}
                >
                    <Text style={styles.switchText}>Équipes</Text>
                </Pressable>
            </View>

            {/* CONTENT */}
            {tab === "bracket" ? renderBracket() : renderTeams()}
            <Modal visible={showAddModal} transparent animationType="slide">
                <View style={{
                    flex: 1,
                    backgroundColor: "rgba(0,0,0,0.7)",
                    justifyContent: "center",
                    padding: 20
                }}>
                    <View style={{
                        backgroundColor: "#0f1f17",
                        borderRadius: 14,
                        padding: 18,
                        borderWidth: 1,
                        borderColor: "#1f4d3a"
                    }}>
                        <Text style={{
                            fontSize: 18,
                            fontWeight: "700",
                            marginBottom: 12,
                            color: "#6ee7b7"
                        }}>
                            Choisir une équipe
                        </Text>

                        <ScrollView style={{ maxHeight: 300 }}>
                            {availableTeams.map((eq) => {
                                const selected = selectedEquipeId === eq.id;

                                return (
                                    <Pressable
                                        key={eq.id}
                                        onPress={() => setSelectedEquipeId(eq.id)}
                                        style={{
                                            padding: 12,
                                            borderRadius: 10,
                                            marginBottom: 8,
                                            backgroundColor: selected ? "#145c3a" : "#12261d",
                                            borderWidth: 1,
                                            borderColor: selected ? "#22c55e" : "#1f4d3a"
                                        }}
                                    >
                                        <Text style={{
                                            color: selected ? "#a7f3d0" : "#d1d5db",
                                            fontWeight: "600"
                                        }}>
                                            {eq.nom}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </ScrollView>

                        {/* ACTIONS */}
                        <View style={{ marginTop: 15 }}>
                            <Pressable
                                onPress={handleAdd}
                                disabled={loadingAdd}
                                style={{
                                    marginTop: 12,
                                    padding: 12,
                                    borderRadius: 10,
                                    backgroundColor: loadingAdd ? "#145c3a" : "#16a34a",
                                    alignItems: "center"
                                }}
                            >
                                <Text style={{
                                    color: "white",
                                    fontWeight: "700"
                                }}>
                                    {loadingAdd ? "Ajout..." : "Ajouter l'équipe"}
                                </Text>
                            </Pressable>

                            <Pressable
                                onPress={() => {
                                    setShowAddModal(false);
                                    setSelectedEquipeId(null);
                                }}
                                style={{ marginTop: 10, alignItems: "center" }}
                            >
                                <Text style={{ color: "#6ee7b7" }}>
                                    Annuler
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>
        </ScrollView>
    );
}

export default TournoisDisplay

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#0b0f0c00",
        padding: 15,
        paddingBottom: 120
    },

    headerCard: {
        backgroundColor: "#121a14cc",
        padding: 15,
        borderRadius: 15,
        flexDirection: "row",
        alignItems: "center",
    },

    title: {
        fontSize: 22,
        fontWeight: "bold",
        color: "#00ff88",
    },

    subtitle: {
        color: "#aaa",
        marginTop: 2,
    },

    deleteBtn: {
        backgroundColor: "rgba(255, 59, 59, 0.9)",
        padding: 10,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
    },

    switchContainer: {
        flexDirection: "row",
        marginTop: 20,
        gap: 10,
    },

    switchBtn: {
        flex: 1,
        padding: 12,
        borderRadius: 10,
        backgroundColor: "#1a241c",
        alignItems: "center",
    },

    activeBtn: {
        backgroundColor: "#00aa55",
    },

    switchText: {
        color: "white",
        fontWeight: "600",
    },

    matchCard: {
        backgroundColor: "#121a14cc",
        padding: 12,
        borderRadius: 12,
        marginBottom: 10,
        borderLeftWidth: 3,
        borderLeftColor: "#00ff88",
    },

    matchCardEmpty: {
        borderLeftColor: "#ff6b6b",
        backgroundColor: "#1a1212cc",
    },

    matchText: {
        color: "white",
        fontSize: 15,
    },

    teamEmpty: {
        color: "#ff6b6b",
        fontStyle: "italic",
    },

    score: {
        color: "#00ff88",
        fontWeight: "bold",
        marginTop: 4,
    },

    subText: {
        color: "#aaa",
        fontSize: 12,
        marginTop: 2,
    },

    teamCard: {
        backgroundColor: "#121a14cc",
        padding: 12,
        borderRadius: 10,
        marginBottom: 10,
    },

    teamText: {
        color: "white",
    },
});